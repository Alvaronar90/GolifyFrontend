import { waitFor } from '@testing-library/react-native';

import { useSessionStore } from '../shared/session/sessionStore';
import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import * as locationsApi from '../locations/api/locationsApi';
import * as courtsApi from './api/courtsApi';
import { CourtsHomeScreen } from './CourtsHomeScreen';

jest.mock('./api/courtsApi');
jest.mock('../locations/api/locationsApi');
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: jest.fn() }),
}));

const obtenerMisCanchasMock = courtsApi.obtenerMisCanchas as jest.Mock;
const buscarCanchasMock = courtsApi.buscarCanchas as jest.Mock;
const obtenerMiSolicitudDuenoMock = courtsApi.obtenerMiSolicitudDueno as jest.Mock;
const listarCanchasPorEstadoMock = courtsApi.listarCanchasPorEstado as jest.Mock;
const obtenerDepartamentosMock = locationsApi.obtenerDepartamentos as jest.Mock;

const SESION_BASE = {
  accessToken: 'a.b.c',
  refreshToken: 'r',
  usuarioId: 'u1',
  email: 'jugador@test.com',
  estado: 'ACTIVA',
};

describe('CourtsHomeScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    obtenerDepartamentosMock.mockResolvedValue([]);
  });

  it('rol DUENO_CANCHA ve el panel de canchas propias', async () => {
    useSessionStore.setState({ sesion: { ...SESION_BASE, rol: 'DUENO_CANCHA' }, hidratada: true });
    obtenerMiSolicitudDuenoMock.mockResolvedValue({ estado: 'APROBADO', creadoEn: '2026-01-01T00:00:00Z' });
    obtenerMisCanchasMock.mockResolvedValue({ items: [] });

    const { getByTestId } = await renderWithProviders(<CourtsHomeScreen />);

    await waitFor(() => {
      expect(getByTestId('mis-canchas-vacio')).toBeTruthy();
    });
    expect(buscarCanchasMock).not.toHaveBeenCalled();
  });

  it('rol distinto de DUENO_CANCHA/ADMIN ve la búsqueda de canchas', async () => {
    useSessionStore.setState({ sesion: { ...SESION_BASE, rol: 'JUGADOR_BASICO' }, hidratada: true });

    const { getByTestId } = await renderWithProviders(<CourtsHomeScreen />);

    await waitFor(() => {
      expect(getByTestId('canchas-sin-municipio')).toBeTruthy();
    });
    expect(buscarCanchasMock).not.toHaveBeenCalled();
    expect(obtenerMisCanchasMock).not.toHaveBeenCalled();
  });

  it('rol ADMIN ve el buscador administrativo por secciones (activas/inactivas)', async () => {
    useSessionStore.setState({ sesion: { ...SESION_BASE, rol: 'ADMIN' }, hidratada: true });
    listarCanchasPorEstadoMock.mockResolvedValue({ items: [], nextCursor: null });

    const { getByTestId } = await renderWithProviders(<CourtsHomeScreen />);

    await waitFor(() => {
      expect(getByTestId('canchas-admin-activas-vacio')).toBeTruthy();
      expect(getByTestId('canchas-admin-inactivas-vacio')).toBeTruthy();
    });
    expect(buscarCanchasMock).not.toHaveBeenCalled();
    expect(obtenerMisCanchasMock).not.toHaveBeenCalled();
    expect(listarCanchasPorEstadoMock).toHaveBeenCalled();
  });
});
