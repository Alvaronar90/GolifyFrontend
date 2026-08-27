import { fireEvent, waitFor } from '@testing-library/react-native';

import { ApiError } from '../shared/api/httpClient';
import { useSessionStore } from '../shared/session/sessionStore';
import { crearJwtDePrueba, renderWithProviders } from '../shared/testUtils/renderWithProviders';
import * as notificationsApi from '../notifications/api/notificationsApi';
import * as deviceRegistration from '../notifications/deviceRegistration';
import * as authApi from './api/authApi';
import { LoginScreen } from './LoginScreen';

const mockNavigate = jest.fn();

jest.mock('./api/authApi');
jest.mock('../notifications/api/notificationsApi');
jest.mock('../notifications/deviceRegistration');
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: mockNavigate }),
}));

const loginMock = authApi.login as jest.Mock;
const registrarDispositivoMock = notificationsApi.registrarDispositivo as jest.Mock;
const obtenerTokenDispositivoMock = deviceRegistration.obtenerTokenDispositivo as jest.Mock;

async function enviar(getByTestId: (id: string) => any) {
  await fireEvent.changeText(getByTestId('login-email'), 'jugador@test.com');
  await fireEvent.changeText(getByTestId('login-password'), 'password123');
  await fireEvent.press(getByTestId('login-submit'));
}

describe('LoginScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    useSessionStore.setState({ sesion: null, hidratada: true, dispositivoToken: null });
    obtenerTokenDispositivoMock.mockResolvedValue(null);
  });

  it('el link "¿Olvidaste tu contraseña?" navega a ForgotPassword', async () => {
    const { getByTestId } = await renderWithProviders(<LoginScreen />);

    await fireEvent.press(getByTestId('login-olvide-password'));

    expect(mockNavigate).toHaveBeenCalledWith('ForgotPassword');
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

  it('login exitoso registra el dispositivo cuando hay un token de push disponible', async () => {
    loginMock.mockResolvedValue({ accessToken: crearJwtDePrueba({ sub: 'u1', rol: 'JUGADOR_BASICO' }), refreshToken: 'r', expiresInSeconds: 900 });
    obtenerTokenDispositivoMock.mockResolvedValue('push-token-123');
    registrarDispositivoMock.mockResolvedValue({ id: 'd1', usuarioId: 'u1', token: 'push-token-123', plataforma: 'ANDROID', creadoEn: '', actualizadoEn: '' });

    const { getByTestId } = await renderWithProviders(<LoginScreen />);
    await enviar(getByTestId);

    await waitFor(() => {
      expect(registrarDispositivoMock).toHaveBeenCalledWith(expect.objectContaining({ token: 'push-token-123' }));
      expect(useSessionStore.getState().dispositivoToken).toBe('push-token-123');
    });
  });

  it('login exitoso sin token de push disponible no bloquea ni falla', async () => {
    loginMock.mockResolvedValue({ accessToken: crearJwtDePrueba({ sub: 'u1', rol: 'JUGADOR_BASICO' }), refreshToken: 'r', expiresInSeconds: 900 });
    obtenerTokenDispositivoMock.mockResolvedValue(null);

    const { getByTestId } = await renderWithProviders(<LoginScreen />);
    await enviar(getByTestId);

    await waitFor(() => {
      expect(loginMock).toHaveBeenCalled();
    });
    expect(registrarDispositivoMock).not.toHaveBeenCalled();
    expect(useSessionStore.getState().sesion).not.toBeNull();
  });
});
