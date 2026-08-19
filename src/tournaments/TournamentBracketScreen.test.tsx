import { fireEvent, waitFor } from '@testing-library/react-native';

import { useSessionStore } from '../shared/session/sessionStore';
import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import * as tournamentsApi from './api/tournamentsApi';
import { TournamentBracketScreen } from './TournamentBracketScreen';

jest.mock('./api/tournamentsApi');

const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: mockNavigate }),
  useRoute: () => ({ params: { tournamentId: 'tn1' } }),
}));

const obtenerTorneoMock = tournamentsApi.obtenerTorneo as jest.Mock;
const obtenerPartidosMock = tournamentsApi.obtenerPartidos as jest.Mock;

const SESION_ORGANIZADOR = { accessToken: 'a', refreshToken: 'r', usuarioId: 'u1', rol: 'JUGADOR_PREMIUM' as const, email: 'ana@test.com', estado: 'ACTIVA' };

function torneo(overrides: Partial<Record<string, unknown>> = {}) {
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
    formato: 'ELIMINACION_SIMPLE',
    equiposInscritos: 3,
    equipos: [],
    ...overrides,
  };
}

describe('TournamentBracketScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    useSessionStore.setState({ sesion: SESION_ORGANIZADOR, hidratada: true });
  });

  it('cuadro de eliminación agrupado por ronda, con lados "por definir"', async () => {
    obtenerTorneoMock.mockResolvedValue(torneo());
    obtenerPartidosMock.mockResolvedValue({
      items: [
        { id: 'p1', ronda: 1, posicion: 0, equipoAId: 'eq1', equipoANombre: 'Tigres', equipoBId: 'eq2', equipoBNombre: 'Leones', estado: 'JUGADO', golesEquipoA: 2, golesEquipoB: 1, ganadorEquipoId: 'eq1', ganadorEquipoNombre: 'Tigres' },
        { id: 'p2', ronda: 2, posicion: 0, equipoAId: null, equipoANombre: null, equipoBId: null, equipoBNombre: null, estado: 'PENDIENTE', golesEquipoA: null, golesEquipoB: null, ganadorEquipoId: null, ganadorEquipoNombre: null },
      ],
    });

    const { getByTestId, getAllByText } = await renderWithProviders(<TournamentBracketScreen />);

    await waitFor(() => expect(getByTestId('cuadro-eliminacion')).toBeTruthy());
    expect(getByTestId('cuadro-partido-p1')).toBeTruthy();
    expect(getByTestId('cuadro-partido-p1-marcador')).toBeTruthy();
    expect(getAllByText('Por definir').length).toBe(2);
  });

  it('calendario de todos contra todos como lista plana', async () => {
    obtenerTorneoMock.mockResolvedValue(torneo({ formato: 'TODOS_CONTRA_TODOS' }));
    obtenerPartidosMock.mockResolvedValue({
      items: [
        { id: 'p1', ronda: 1, posicion: 0, equipoAId: 'eq1', equipoANombre: 'Tigres', equipoBId: 'eq2', equipoBNombre: 'Leones', estado: 'PENDIENTE', golesEquipoA: null, golesEquipoB: null, ganadorEquipoId: null, ganadorEquipoNombre: null },
      ],
    });

    const { getByTestId } = await renderWithProviders(<TournamentBracketScreen />);

    await waitFor(() => expect(getByTestId('cuadro-calendario')).toBeTruthy());
    expect(getByTestId('cuadro-partido-p1')).toBeTruthy();
  });

  it('torneo sin iniciar muestra un estado vacío', async () => {
    obtenerTorneoMock.mockResolvedValue(torneo({ estado: 'ABIERTO' }));
    obtenerPartidosMock.mockResolvedValue({ items: [] });

    const { getByTestId } = await renderWithProviders(<TournamentBracketScreen />);

    await waitFor(() => expect(getByTestId('cuadro-vacio')).toBeTruthy());
  });

  it('error de red muestra mensaje con opción de reintentar', async () => {
    obtenerTorneoMock.mockResolvedValue(torneo());
    obtenerPartidosMock.mockRejectedValue(new Error('network down'));

    const { getByText } = await renderWithProviders(<TournamentBracketScreen />);

    await waitFor(() => {
      expect(getByText('No se pudo conectar con el servidor.')).toBeTruthy();
      expect(getByText('Reintentar')).toBeTruthy();
    });
  });

  it('un partido operable navega al formulario de resultado', async () => {
    obtenerTorneoMock.mockResolvedValue(torneo());
    obtenerPartidosMock.mockResolvedValue({
      items: [
        { id: 'p1', ronda: 1, posicion: 0, equipoAId: 'eq1', equipoANombre: 'Tigres', equipoBId: 'eq2', equipoBNombre: 'Leones', estado: 'PENDIENTE', golesEquipoA: null, golesEquipoB: null, ganadorEquipoId: null, ganadorEquipoNombre: null },
      ],
    });

    const { getByTestId } = await renderWithProviders(<TournamentBracketScreen />);
    await waitFor(() => expect(getByTestId('cuadro-partido-p1')).toBeTruthy());

    await fireEvent.press(getByTestId('cuadro-partido-p1'));

    expect(mockNavigate).toHaveBeenCalledWith('MatchResult', { tournamentId: 'tn1', partidoId: 'p1' });
  });
});
