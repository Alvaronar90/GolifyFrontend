import { fireEvent, waitFor } from '@testing-library/react-native';

import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import { ApiError } from '../shared/api/httpClient';
import * as tournamentsApi from './api/tournamentsApi';
import { MatchResultFormScreen } from './MatchResultFormScreen';

jest.mock('./api/tournamentsApi');

const mockGoBack = jest.fn();
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ goBack: mockGoBack }),
  useRoute: () => ({ params: { tournamentId: 'tn1', partidoId: 'p1' } }),
}));

const obtenerTorneoMock = tournamentsApi.obtenerTorneo as jest.Mock;
const obtenerPartidosMock = tournamentsApi.obtenerPartidos as jest.Mock;
const registrarResultadoMock = tournamentsApi.registrarResultado as jest.Mock;

function torneo(formato: string) {
  return {
    id: 'tn1',
    organizadorId: 'u1',
    organizadorNombre: 'Ana',
    organizadorFotoUrl: null,
    nombre: 'Copa Verano',
    descripcion: null,
    ciudad: 'Pasto',
    departamento: 'Nariño',
    fechaInicio: '2026-09-01T00:00:00Z',
    cupoMaximoEquipos: 8,
    estado: 'EN_CURSO',
    formato,
    equiposInscritos: 2,
    equipos: [],
  };
}

const PARTIDO = {
  id: 'p1',
  ronda: 1,
  posicion: 0,
  equipoAId: 'eq1',
  equipoANombre: 'Tigres',
  equipoBId: 'eq2',
  equipoBNombre: 'Leones',
  estado: 'PENDIENTE',
  golesEquipoA: null,
  golesEquipoB: null,
  ganadorEquipoId: null,
  ganadorEquipoNombre: null,
};

describe('MatchResultFormScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    obtenerPartidosMock.mockResolvedValue({ items: [PARTIDO] });
  });

  it('registro exitoso sin empate', async () => {
    obtenerTorneoMock.mockResolvedValue(torneo('ELIMINACION_SIMPLE'));
    registrarResultadoMock.mockResolvedValue({ ...PARTIDO, estado: 'JUGADO', golesEquipoA: 3, golesEquipoB: 1, ganadorEquipoId: 'eq1', ganadorEquipoNombre: 'Tigres' });

    const { getByTestId } = await renderWithProviders(<MatchResultFormScreen />);
    await waitFor(() => expect(getByTestId('resultado-goles-a')).toBeTruthy());

    await fireEvent.changeText(getByTestId('resultado-goles-a'), '3');
    await fireEvent.changeText(getByTestId('resultado-goles-b'), '1');
    await fireEvent.press(getByTestId('resultado-guardar'));

    await waitFor(() => {
      expect(registrarResultadoMock).toHaveBeenCalledWith('tn1', 'p1', { golesEquipoA: 3, golesEquipoB: 1 });
      expect(mockGoBack).toHaveBeenCalled();
    });
  });

  it('empate en eliminación simple exige elegir ganador', async () => {
    obtenerTorneoMock.mockResolvedValue(torneo('ELIMINACION_SIMPLE'));

    const { getByTestId, getByText } = await renderWithProviders(<MatchResultFormScreen />);
    await waitFor(() => expect(getByTestId('resultado-goles-a')).toBeTruthy());

    await fireEvent.changeText(getByTestId('resultado-goles-a'), '1');
    await fireEvent.changeText(getByTestId('resultado-goles-b'), '1');
    await fireEvent.press(getByTestId('resultado-guardar'));

    await waitFor(() => {
      expect(getByText('Elegí un equipo ganador antes de continuar.')).toBeTruthy();
    });
    expect(registrarResultadoMock).not.toHaveBeenCalled();

    await fireEvent.press(getByText('Tigres'));
    await fireEvent.press(getByTestId('resultado-guardar'));

    await waitFor(() => {
      expect(registrarResultadoMock).toHaveBeenCalledWith('tn1', 'p1', { golesEquipoA: 1, golesEquipoB: 1, ganadorEquipoId: 'eq1' });
    });
  });

  it('empate en todos contra todos se envía sin pedir ganador', async () => {
    obtenerTorneoMock.mockResolvedValue(torneo('TODOS_CONTRA_TODOS'));
    registrarResultadoMock.mockResolvedValue({ ...PARTIDO, estado: 'JUGADO', golesEquipoA: 2, golesEquipoB: 2 });

    const { getByTestId, queryByText } = await renderWithProviders(<MatchResultFormScreen />);
    await waitFor(() => expect(getByTestId('resultado-goles-a')).toBeTruthy());

    await fireEvent.changeText(getByTestId('resultado-goles-a'), '2');
    await fireEvent.changeText(getByTestId('resultado-goles-b'), '2');
    expect(queryByText('Empate — elegí el equipo ganador')).toBeNull();

    await fireEvent.press(getByTestId('resultado-guardar'));

    await waitFor(() => {
      expect(registrarResultadoMock).toHaveBeenCalledWith('tn1', 'p1', { golesEquipoA: 2, golesEquipoB: 2 });
    });
  });

  it('409 partido no operable muestra un mensaje específico', async () => {
    obtenerTorneoMock.mockResolvedValue(torneo('ELIMINACION_SIMPLE'));
    registrarResultadoMock.mockRejectedValue(new ApiError(409, 'Ya jugado'));

    const { getByTestId, getByText } = await renderWithProviders(<MatchResultFormScreen />);
    await waitFor(() => expect(getByTestId('resultado-goles-a')).toBeTruthy());

    await fireEvent.changeText(getByTestId('resultado-goles-a'), '3');
    await fireEvent.changeText(getByTestId('resultado-goles-b'), '1');
    await fireEvent.press(getByTestId('resultado-guardar'));

    await waitFor(() => {
      expect(getByText('Este partido ya no se puede cargar (ya tiene resultado, o un equipo todavía no está definido).')).toBeTruthy();
    });
  });

  it('error de red muestra un mensaje genérico sin perder los goles ingresados', async () => {
    obtenerTorneoMock.mockResolvedValue(torneo('ELIMINACION_SIMPLE'));
    registrarResultadoMock.mockRejectedValue(new Error('network down'));

    const { getByTestId, getByText } = await renderWithProviders(<MatchResultFormScreen />);
    await waitFor(() => expect(getByTestId('resultado-goles-a')).toBeTruthy());

    await fireEvent.changeText(getByTestId('resultado-goles-a'), '3');
    await fireEvent.changeText(getByTestId('resultado-goles-b'), '1');
    await fireEvent.press(getByTestId('resultado-guardar'));

    await waitFor(() => {
      expect(getByText('No se pudo guardar el resultado. Revisá tu conexión e intentá de nuevo.')).toBeTruthy();
    });
    expect(getByTestId('resultado-goles-a').props.value).toBe('3');
  });
});
