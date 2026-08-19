import { waitFor } from '@testing-library/react-native';

import { useSessionStore } from '../shared/session/sessionStore';
import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import * as courtsApi from './api/courtsApi';
import { CourtsHomeScreen } from './CourtsHomeScreen';

jest.mock('./api/courtsApi');
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: jest.fn() }),
}));

const obtenerMisCanchasMock = courtsApi.obtenerMisCanchas as jest.Mock;
const buscarCanchasMock = courtsApi.buscarCanchas as jest.Mock;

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
  });

  it('rol DUENO_CANCHA ve el panel de canchas propias', async () => {
    useSessionStore.setState({ sesion: { ...SESION_BASE, rol: 'DUENO_CANCHA' }, hidratada: true });
    obtenerMisCanchasMock.mockResolvedValue({ items: [] });

    const { getByTestId } = await renderWithProviders(<CourtsHomeScreen />);

    await waitFor(() => {
      expect(getByTestId('mis-canchas-vacio')).toBeTruthy();
    });
    expect(buscarCanchasMock).not.toHaveBeenCalled();
  });

  it('rol distinto de DUENO_CANCHA ve la búsqueda de canchas', async () => {
    useSessionStore.setState({ sesion: { ...SESION_BASE, rol: 'JUGADOR_BASICO' }, hidratada: true });
    buscarCanchasMock.mockResolvedValue({ items: [], nextCursor: null });

    const { getByTestId } = await renderWithProviders(<CourtsHomeScreen />);

    await waitFor(() => {
      expect(getByTestId('canchas-vacio')).toBeTruthy();
    });
    expect(obtenerMisCanchasMock).not.toHaveBeenCalled();
  });
});
