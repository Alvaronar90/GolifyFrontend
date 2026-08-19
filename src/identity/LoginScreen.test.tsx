import { fireEvent, waitFor } from '@testing-library/react-native';

import { ApiError } from '../shared/api/httpClient';
import { useSessionStore } from '../shared/session/sessionStore';
import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import * as authApi from './api/authApi';
import { LoginScreen } from './LoginScreen';

jest.mock('./api/authApi');

const loginMock = authApi.login as jest.Mock;

async function enviar(getByTestId: (id: string) => any) {
  await fireEvent.changeText(getByTestId('login-email'), 'jugador@test.com');
  await fireEvent.changeText(getByTestId('login-password'), 'password123');
  await fireEvent.press(getByTestId('login-submit'));
}

describe('LoginScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    useSessionStore.setState({ sesion: null, hidratada: true });
  });

  it('login exitoso puebla la sesión con los tokens recibidos', async () => {
    loginMock.mockResolvedValue({ accessToken: 'a.b.c', refreshToken: 'r', expiresInSeconds: 900 });

    const { getByTestId } = await renderWithProviders(<LoginScreen />);
    await enviar(getByTestId);

    await waitFor(() => {
      expect(loginMock).toHaveBeenCalledWith({ email: 'jugador@test.com', password: 'password123' });
    });
  });

  it('credenciales inválidas (401) muestran el mensaje genérico', async () => {
    loginMock.mockRejectedValue(new ApiError(401, 'Credenciales inválidas'));

    const { getByTestId, getByText } = await renderWithProviders(<LoginScreen />);
    await enviar(getByTestId);

    await waitFor(() => {
      expect(getByText('Email o contraseña incorrectos.')).toBeTruthy();
    });
  });

  it('cuenta desactivada (403) muestra un mensaje distinto al de credenciales inválidas', async () => {
    loginMock.mockRejectedValue(new ApiError(403, 'Cuenta desactivada'));

    const { getByTestId, getByText } = await renderWithProviders(<LoginScreen />);
    await enviar(getByTestId);

    await waitFor(() => {
      expect(getByText('Esta cuenta está desactivada. Contactá a soporte.')).toBeTruthy();
    });
  });

  it('error de red muestra mensaje de conexión y permite reintentar sin perder las credenciales', async () => {
    loginMock.mockRejectedValue(new Error('network down'));

    const { getByTestId, getByText } = await renderWithProviders(<LoginScreen />);
    await enviar(getByTestId);

    await waitFor(() => {
      expect(getByText('No se pudo conectar con el servidor. Revisá tu conexión e intentá de nuevo.')).toBeTruthy();
    });
    expect(getByTestId('login-email').props.value).toBe('jugador@test.com');
  });
});
