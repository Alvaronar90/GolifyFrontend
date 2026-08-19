import { fireEvent, waitFor } from '@testing-library/react-native';

import { useSessionStore } from '../shared/session/sessionStore';
import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import * as authApi from './api/authApi';
import { ProfileScreen } from './ProfileScreen';

jest.mock('./api/authApi');

const logoutMock = authApi.logout as jest.Mock;
const SESION_DE_PRUEBA = {
  accessToken: 'a.b.c',
  refreshToken: 'r',
  usuarioId: 'u1',
  rol: 'JUGADOR_BASICO' as const,
  email: 'jugador@test.com',
  estado: 'ACTIVA',
};

describe('ProfileScreen — logout', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    useSessionStore.setState({ sesion: SESION_DE_PRUEBA, hidratada: true });
  });

  it('logout exitoso limpia la sesión local', async () => {
    logoutMock.mockResolvedValue(undefined);

    const { getByText } = await renderWithProviders(<ProfileScreen />);
    await fireEvent.press(getByText('Cerrar sesión'));

    await waitFor(() => {
      expect(useSessionStore.getState().sesion).toBeNull();
    });
  });

  it('logout con error de red también limpia la sesión local (design.md D5)', async () => {
    logoutMock.mockRejectedValue(new Error('network down'));

    const { getByText } = await renderWithProviders(<ProfileScreen />);
    await fireEvent.press(getByText('Cerrar sesión'));

    await waitFor(() => {
      expect(useSessionStore.getState().sesion).toBeNull();
    });
  });
});
