import { waitFor } from '@testing-library/react-native';

import { useSessionStore } from '../shared/session/sessionStore';
import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import * as subscriptionsApi from '../subscriptions/api/subscriptionsApi';
import * as matchesApi from './api/matchesApi';
import { MatchesHomeScreen } from './MatchesHomeScreen';

jest.mock('./api/matchesApi');
jest.mock('../subscriptions/api/subscriptionsApi');
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: jest.fn() }),
}));

const obtenerMisEncuentrosMock = matchesApi.obtenerMisEncuentros as jest.Mock;
const buscarEncuentrosMock = matchesApi.buscarEncuentros as jest.Mock;
const obtenerMiSuscripcionMock = subscriptionsApi.obtenerMiSuscripcion as jest.Mock;

const SESION_BASE = { accessToken: 'a', refreshToken: 'r', usuarioId: 'u1', email: 'ana@test.com', estado: 'ACTIVA' };

describe('MatchesHomeScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    obtenerMiSuscripcionMock.mockResolvedValue({ usuarioId: 'u1', tienePremium: false, activadaEn: null });
  });

  it('rol JUGADOR_BASICO ve "mis encuentros"', async () => {
    useSessionStore.setState({ sesion: { ...SESION_BASE, rol: 'JUGADOR_BASICO' }, hidratada: true });
    obtenerMisEncuentrosMock.mockResolvedValue({ items: [] });

    const { getByTestId } = await renderWithProviders(<MatchesHomeScreen />);

    await waitFor(() => {
      expect(getByTestId('mis-encuentros-vacio')).toBeTruthy();
    });
    expect(buscarEncuentrosMock).not.toHaveBeenCalled();
  });

  it('rol distinto de JUGADOR_BASICO ve la búsqueda pública', async () => {
    useSessionStore.setState({ sesion: { ...SESION_BASE, rol: 'JUGADOR_PREMIUM' }, hidratada: true });
    buscarEncuentrosMock.mockResolvedValue({ items: [], nextCursor: null });

    const { getByTestId } = await renderWithProviders(<MatchesHomeScreen />);

    await waitFor(() => {
      expect(getByTestId('encuentros-vacio')).toBeTruthy();
    });
    expect(obtenerMisEncuentrosMock).not.toHaveBeenCalled();
  });
});
