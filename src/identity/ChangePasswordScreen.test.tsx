import { fireEvent, waitFor } from '@testing-library/react-native';

import { ApiError } from '../shared/api/httpClient';
import { useSessionStore } from '../shared/session/sessionStore';
import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import * as authApi from './api/authApi';
import { ChangePasswordScreen } from './ChangePasswordScreen';

jest.mock('./api/authApi');

const changePasswordMock = authApi.changePassword as jest.Mock;

async function completarFormulario(getByTestId: (id: string) => any) {
  await fireEvent.changeText(getByTestId('change-password-actual'), 'actual123');
  await fireEvent.changeText(getByTestId('change-password-nueva'), 'nuevaClave123');
  await fireEvent.changeText(getByTestId('change-password-confirmacion'), 'nuevaClave123');
}

describe('ChangePasswordScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    useSessionStore.setState({
      sesion: { accessToken: 'a', refreshToken: 'r', usuarioId: 'u1', rol: 'JUGADOR_BASICO', email: null, estado: null },
      hidratada: true,
      dispositivoToken: null,
    });
  });

  it('cambio exitoso limpia la sesión local y muestra el mensaje de éxito', async () => {
    changePasswordMock.mockResolvedValue(undefined);

    const { getByTestId, getByText } = await renderWithProviders(<ChangePasswordScreen />);
    await completarFormulario(getByTestId);
    await fireEvent.press(getByTestId('change-password-submit'));

    await waitFor(() => {
      expect(changePasswordMock).toHaveBeenCalledWith({ currentPassword: 'actual123', newPassword: 'nuevaClave123' });
      expect(useSessionStore.getState().sesion).toBeNull();
      expect(getByText('Contraseña actualizada. Iniciá sesión de nuevo con tu nueva contraseña.')).toBeTruthy();
    });
  });

  it('contraseña actual incorrecta (401) no limpia la sesión', async () => {
    changePasswordMock.mockRejectedValue(new ApiError(401, 'Contraseña incorrecta'));

    const { getByTestId, getByText } = await renderWithProviders(<ChangePasswordScreen />);
    await completarFormulario(getByTestId);
    await fireEvent.press(getByTestId('change-password-submit'));

    await waitFor(() => {
      expect(getByText('La contraseña actual no es correcta.')).toBeTruthy();
    });
    expect(useSessionStore.getState().sesion).not.toBeNull();
  });

  it('nueva contraseña débil (400) no limpia la sesión', async () => {
    changePasswordMock.mockRejectedValue(new ApiError(400, 'Contraseña débil'));

    const { getByTestId, getByText } = await renderWithProviders(<ChangePasswordScreen />);
    await completarFormulario(getByTestId);
    await fireEvent.press(getByTestId('change-password-submit'));

    await waitFor(() => {
      expect(getByText('La nueva contraseña no cumple los requisitos mínimos.')).toBeTruthy();
    });
    expect(useSessionStore.getState().sesion).not.toBeNull();
  });
});
