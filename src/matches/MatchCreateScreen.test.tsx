import { fireEvent, waitFor } from '@testing-library/react-native';

import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import { ApiError } from '../shared/api/httpClient';
import * as matchesApi from './api/matchesApi';
import { MatchCreateScreen } from './MatchCreateScreen';

jest.mock('./api/matchesApi');

const mockUseRoute = jest.fn();
const mockReplace = jest.fn();
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: jest.fn(), replace: mockReplace }),
  useRoute: () => mockUseRoute(),
}));

const crearEncuentroMock = matchesApi.crearEncuentro as jest.Mock;

const ENCUENTRO_CREADO = {
  id: 'e1',
  organizadorId: 'u1',
  organizadorNombre: 'Ana',
  organizadorFotoUrl: null,
  reservaId: null,
  canchaId: null,
  titulo: 'Partido',
  descripcion: null,
  nivel: 'ENTRENAMIENTO',
  cupoMaximo: 4,
  cuposRestantes: 4,
  inicio: '2026-09-01T18:00:00Z',
  fin: '2026-09-01T19:00:00Z',
  estado: 'ABIERTO',
  creadoEn: '2026-08-01T00:00:00Z',
  participantes: [],
};

describe('MatchCreateScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('creación con reserva hereda cancha y horario (no pide fecha/hora)', async () => {
    mockUseRoute.mockReturnValue({ params: { reservaId: 'r1' } });
    crearEncuentroMock.mockResolvedValue(ENCUENTRO_CREADO);

    const { getByTestId, queryByTestId } = await renderWithProviders(<MatchCreateScreen />);
    expect(queryByTestId('encuentro-fecha')).toBeNull();

    await fireEvent.changeText(getByTestId('encuentro-titulo'), 'Partido');
    await fireEvent.press(getByTestId('encuentro-guardar'));

    await waitFor(() => {
      expect(crearEncuentroMock).toHaveBeenCalledWith(expect.objectContaining({ titulo: 'Partido', reservaId: 'r1' }));
      expect(mockReplace).toHaveBeenCalledWith('MatchDetail', { encuentroId: 'e1' });
    });
  });

  it('creación libre envía inicio y fin', async () => {
    mockUseRoute.mockReturnValue({ params: {} });
    crearEncuentroMock.mockResolvedValue(ENCUENTRO_CREADO);

    const { getByTestId } = await renderWithProviders(<MatchCreateScreen />);
    expect(getByTestId('encuentro-fecha')).toBeTruthy();

    await fireEvent.changeText(getByTestId('encuentro-titulo'), 'Partido libre');
    await fireEvent.press(getByTestId('encuentro-guardar'));

    await waitFor(() => {
      expect(crearEncuentroMock).toHaveBeenCalledWith(
        expect.objectContaining({ titulo: 'Partido libre', inicio: expect.any(String), fin: expect.any(String) }),
      );
    });
  });

  it('cupo menor a 2 bloquea el envío en cliente', async () => {
    mockUseRoute.mockReturnValue({ params: {} });

    const { getByTestId, getByText } = await renderWithProviders(<MatchCreateScreen />);

    await fireEvent.changeText(getByTestId('encuentro-titulo'), 'Partido');
    await fireEvent.changeText(getByTestId('encuentro-cupo'), '1');
    await fireEvent.press(getByTestId('encuentro-guardar'));

    await waitFor(() => {
      expect(getByText('El cupo máximo debe ser un número entero de al menos 2.')).toBeTruthy();
    });
    expect(crearEncuentroMock).not.toHaveBeenCalled();
  });

  it('409 (reserva ya usada) muestra un mensaje específico', async () => {
    mockUseRoute.mockReturnValue({ params: { reservaId: 'r1' } });
    crearEncuentroMock.mockRejectedValue(new ApiError(409, 'Reserva ya usada'));

    const { getByTestId, getByText } = await renderWithProviders(<MatchCreateScreen />);
    await fireEvent.changeText(getByTestId('encuentro-titulo'), 'Partido');
    await fireEvent.press(getByTestId('encuentro-guardar'));

    await waitFor(() => {
      expect(getByText('Esa reserva ya tiene un encuentro, o ya no está vigente.')).toBeTruthy();
    });
  });

  it('403 (reserva ajena) muestra un mensaje específico', async () => {
    mockUseRoute.mockReturnValue({ params: { reservaId: 'r1' } });
    crearEncuentroMock.mockRejectedValue(new ApiError(403, 'Reserva ajena'));

    const { getByTestId, getByText } = await renderWithProviders(<MatchCreateScreen />);
    await fireEvent.changeText(getByTestId('encuentro-titulo'), 'Partido');
    await fireEvent.press(getByTestId('encuentro-guardar'));

    await waitFor(() => {
      expect(getByText('Esa reserva no te pertenece.')).toBeTruthy();
    });
  });

  it('error de red muestra un mensaje genérico', async () => {
    mockUseRoute.mockReturnValue({ params: {} });
    crearEncuentroMock.mockRejectedValue(new Error('network down'));

    const { getByTestId, getByText } = await renderWithProviders(<MatchCreateScreen />);
    await fireEvent.changeText(getByTestId('encuentro-titulo'), 'Partido');
    await fireEvent.press(getByTestId('encuentro-guardar'));

    await waitFor(() => {
      expect(getByText('No se pudo crear el encuentro. Revisá tu conexión e intentá de nuevo.')).toBeTruthy();
    });
  });

  it('las nuevas etiquetas de nivel están disponibles', async () => {
    mockUseRoute.mockReturnValue({ params: {} });

    const { getByText } = await renderWithProviders(<MatchCreateScreen />);

    expect(getByText('Entrenamiento')).toBeTruthy();
    expect(getByText('Recreativo')).toBeTruthy();
    expect(getByText('Competitivo')).toBeTruthy();
  });

  it('envía rango de edad, género y tipo de invitación por default', async () => {
    mockUseRoute.mockReturnValue({ params: {} });
    crearEncuentroMock.mockResolvedValue(ENCUENTRO_CREADO);

    const { getByTestId } = await renderWithProviders(<MatchCreateScreen />);
    await fireEvent.changeText(getByTestId('encuentro-titulo'), 'Partido');
    await fireEvent.press(getByTestId('encuentro-guardar'));

    await waitFor(() => {
      expect(crearEncuentroMock).toHaveBeenCalledWith(
        expect.objectContaining({ rangoEdad: undefined, genero: 'MIXTO', tipoInvitacion: 'ABIERTA' }),
      );
    });
  });

  it('rango de edad Personalizado con edades válidas envía edadMinima/edadMaxima', async () => {
    mockUseRoute.mockReturnValue({ params: {} });
    crearEncuentroMock.mockResolvedValue(ENCUENTRO_CREADO);

    const { getByTestId, getByText } = await renderWithProviders(<MatchCreateScreen />);
    await fireEvent.changeText(getByTestId('encuentro-titulo'), 'Partido');
    await fireEvent.press(getByText('Personalizado'));
    await fireEvent.changeText(getByTestId('encuentro-edad-minima'), '18');
    await fireEvent.changeText(getByTestId('encuentro-edad-maxima'), '30');
    await fireEvent.press(getByTestId('encuentro-guardar'));

    await waitFor(() => {
      expect(crearEncuentroMock).toHaveBeenCalledWith(
        expect.objectContaining({ rangoEdad: 'PERSONALIZADO', edadMinima: 18, edadMaxima: 30 }),
      );
    });
  });

  it('rango de edad Personalizado incompleto bloquea el envío en cliente', async () => {
    mockUseRoute.mockReturnValue({ params: {} });

    const { getByTestId, getByText } = await renderWithProviders(<MatchCreateScreen />);
    await fireEvent.changeText(getByTestId('encuentro-titulo'), 'Partido');
    await fireEvent.press(getByText('Personalizado'));
    await fireEvent.press(getByTestId('encuentro-guardar'));

    await waitFor(() => {
      expect(getByText('La edad mínima y máxima son obligatorias, y la mínima debe ser menor que la máxima.')).toBeTruthy();
    });
    expect(crearEncuentroMock).not.toHaveBeenCalled();
  });

  it('rango de edad Personalizado con mínima >= máxima bloquea el envío en cliente', async () => {
    mockUseRoute.mockReturnValue({ params: {} });

    const { getByTestId, getByText } = await renderWithProviders(<MatchCreateScreen />);
    await fireEvent.changeText(getByTestId('encuentro-titulo'), 'Partido');
    await fireEvent.press(getByText('Personalizado'));
    await fireEvent.changeText(getByTestId('encuentro-edad-minima'), '30');
    await fireEvent.changeText(getByTestId('encuentro-edad-maxima'), '18');
    await fireEvent.press(getByTestId('encuentro-guardar'));

    await waitFor(() => {
      expect(getByText('La edad mínima y máxima son obligatorias, y la mínima debe ser menor que la máxima.')).toBeTruthy();
    });
    expect(crearEncuentroMock).not.toHaveBeenCalled();
  });

  it('permite elegir género y tipo de invitación', async () => {
    mockUseRoute.mockReturnValue({ params: {} });
    crearEncuentroMock.mockResolvedValue(ENCUENTRO_CREADO);

    const { getByTestId, getByText } = await renderWithProviders(<MatchCreateScreen />);
    await fireEvent.changeText(getByTestId('encuentro-titulo'), 'Partido');
    await fireEvent.press(getByText('Femenino'));
    await fireEvent.press(getByText('Cerrada'));
    await fireEvent.press(getByTestId('encuentro-guardar'));

    await waitFor(() => {
      expect(crearEncuentroMock).toHaveBeenCalledWith(expect.objectContaining({ genero: 'FEMENINO', tipoInvitacion: 'CERRADA' }));
    });
  });
});
