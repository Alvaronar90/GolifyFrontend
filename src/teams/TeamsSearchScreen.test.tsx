import { fireEvent, waitFor } from '@testing-library/react-native';

import { useSessionStore } from '../shared/session/sessionStore';
import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import * as subscriptionsApi from '../subscriptions/api/subscriptionsApi';
import * as teamsApi from './api/teamsApi';
import { TeamsSearchScreen } from './TeamsSearchScreen';

jest.mock('./api/teamsApi');
jest.mock('../subscriptions/api/subscriptionsApi');
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: jest.fn() }),
}));

const buscarEquiposMock = teamsApi.buscarEquipos as jest.Mock;
const obtenerMiSuscripcionMock = subscriptionsApi.obtenerMiSuscripcion as jest.Mock;

const EQUIPO_1 = {
  id: 't1',
  capitanId: 'u1',
  capitanNombre: 'Ana',
  capitanFotoUrl: null,
  nombre: 'Los Tigres',
  descripcion: null,
  ciudad: 'Pasto',
  departamento: 'Nariño',
  categoria: 'RECREATIVO',
  escudoUrl: null,
  estado: 'ACTIVO',
  visibleEnBusqueda: true,
  creadoEn: '2026-08-01T00:00:00Z',
  actualizadoEn: '2026-08-01T00:00:00Z',
};

const EQUIPO_2 = { ...EQUIPO_1, id: 't2', nombre: 'Las Águilas' };

const SESION = { accessToken: 'a', refreshToken: 'r', usuarioId: 'u1', rol: 'JUGADOR_PREMIUM' as const, email: 'ana@test.com', estado: 'ACTIVA' };

describe('TeamsSearchScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    useSessionStore.setState({ sesion: SESION, hidratada: true });
    obtenerMiSuscripcionMock.mockResolvedValue({ usuarioId: 'u1', tienePremium: false, activadaEn: null });
  });

  it('muestra el botón "Crear equipo" solo con Premium activo', async () => {
    obtenerMiSuscripcionMock.mockResolvedValue({ usuarioId: 'u1', tienePremium: true, activadaEn: '2026-08-01T00:00:00Z' });
    buscarEquiposMock.mockResolvedValue({ items: [], siguienteCursor: null });

    const { getByTestId } = await renderWithProviders(<TeamsSearchScreen />);

    await waitFor(() => {
      expect(getByTestId('equipos-crear')).toBeTruthy();
    });
  });

  it('no muestra el botón "Crear equipo" sin Premium', async () => {
    buscarEquiposMock.mockResolvedValue({ items: [], siguienteCursor: null });

    const { queryByTestId, getByTestId } = await renderWithProviders(<TeamsSearchScreen />);

    await waitFor(() => expect(getByTestId('equipos-vacio')).toBeTruthy());
    expect(queryByTestId('equipos-crear')).toBeNull();
  });

  it('cargar más agrega la siguiente página', async () => {
    buscarEquiposMock.mockResolvedValueOnce({ items: [EQUIPO_1], siguienteCursor: 'cursor-2' }).mockResolvedValueOnce({ items: [EQUIPO_2], siguienteCursor: null });

    const { getByTestId } = await renderWithProviders(<TeamsSearchScreen />);
    await waitFor(() => expect(getByTestId('equipos-cargar-mas')).toBeTruthy());

    await fireEvent.press(getByTestId('equipos-cargar-mas'));

    await waitFor(() => {
      expect(getByTestId('equipo-item-t1')).toBeTruthy();
      expect(getByTestId('equipo-item-t2')).toBeTruthy();
    });
  });

  it('filtrar por categoría llama a la búsqueda con ese filtro', async () => {
    buscarEquiposMock.mockResolvedValue({ items: [EQUIPO_1], siguienteCursor: null });

    const { getByText } = await renderWithProviders(<TeamsSearchScreen />);
    await waitFor(() => expect(buscarEquiposMock).toHaveBeenCalled());

    await fireEvent.press(getByText('Competitivo'));

    await waitFor(() => {
      expect(buscarEquiposMock).toHaveBeenCalledWith(
        expect.objectContaining({ categoria: 'COMPETITIVO' }),
      );
    });
  });

  it('buscar por nombre llama a la búsqueda con ese filtro', async () => {
    buscarEquiposMock.mockResolvedValue({ items: [EQUIPO_1], siguienteCursor: null });

    const { getByTestId } = await renderWithProviders(<TeamsSearchScreen />);
    await waitFor(() => expect(buscarEquiposMock).toHaveBeenCalled());

    await fireEvent.changeText(getByTestId('equipos-buscar-nombre'), 'Tigres');

    await waitFor(() => {
      expect(buscarEquiposMock).toHaveBeenCalledWith(expect.objectContaining({ nombre: 'Tigres' }));
    });
  });

  it('sin resultados muestra un estado vacío', async () => {
    buscarEquiposMock.mockResolvedValue({ items: [], siguienteCursor: null });

    const { getByTestId } = await renderWithProviders(<TeamsSearchScreen />);

    await waitFor(() => {
      expect(getByTestId('equipos-vacio')).toBeTruthy();
    });
  });

  it('error de red muestra mensaje con opción de reintentar', async () => {
    buscarEquiposMock.mockRejectedValue(new Error('network down'));

    const { getByText } = await renderWithProviders(<TeamsSearchScreen />);

    await waitFor(() => {
      expect(getByText('No se pudo conectar con el servidor.')).toBeTruthy();
      expect(getByText('Reintentar')).toBeTruthy();
    });
  });
});
