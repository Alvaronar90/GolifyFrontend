import { fireEvent, waitFor } from '@testing-library/react-native';

import { ApiError } from '../shared/api/httpClient';
import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import * as authApi from './api/authApi';
import { ResetPasswordScreen } from './ResetPasswordScreen';

const mockNavigate = jest.fn();
let mockRouteParams: { token?: string } | undefined;

jest.mock('./api/authApi');
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: mockNavigate }),
  useRoute: () => ({ params: mockRouteParams }),
}));

const resetPasswordMock = authApi.resetPassword as jest.Mock;

async function completarNuevaContrasena(getByTestId: (id: string) => any) {
  await fireEvent.changeText(getByTestId('reset-password-nueva'), 'nuevaClave123');
  await fireEvent.changeText(getByTestId('reset-password-confirmacion'), 'nuevaClave123');
}

describe('ResetPasswordScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    mockRouteParams = undefined;
  });

  it('prellena el campo de token cuando viene de un deep link', async () => {
    mockRouteParams = { token: 'token-del-deep-link' };

    const { getByTestId } = await renderWithProviders(<ResetPasswordScreen />);

    expect(getByTestId('reset-password-token').props.value).toBe('token-del-deep-link');
  });

  it('sin deep link, el campo de token queda vacío para pegado manual', async () => {
    const { getByTestId } = await renderWithProviders(<ResetPasswordScreen />);

    expect(getByTestId('reset-password-token').props.value).toBe('');
  });

  it('confirmación exitosa navega a Login', async () => {
    resetPasswordMock.mockResolvedValue(undefined);
    mockRouteParams = { token: 'token-valido' };

    const { getByTestId } = await renderWithProviders(<ResetPasswordScreen />);
    await completarNuevaContrasena(getByTestId);
    await fireEvent.press(getByTestId('reset-password-submit'));

    await waitFor(() => {
      expect(resetPasswordMock).toHaveBeenCalledWith({ token: 'token-valido', newPassword: 'nuevaClave123' });
      expect(mockNavigate).toHaveBeenCalledWith('Login');
    });
  });

  it('token inválido o expirado (401) muestra error genérico', async () => {
    resetPasswordMock.mockRejectedValue(new ApiError(401, 'Token inválido'));
    mockRouteParams = { token: 'token-vencido' };

    const { getByTestId, getByText } = await renderWithProviders(<ResetPasswordScreen />);
    await completarNuevaContrasena(getByTestId);
    await fireEvent.press(getByTestId('reset-password-submit'));

    await waitFor(() => {
      expect(getByText('El código de recuperación no es válido o expiró. Solicitá uno nuevo.')).toBeTruthy();
    });
    expect(mockNavigate).not.toHaveBeenCalledWith('Login');
  });

  it('nueva contraseña débil (400) muestra error de validación', async () => {
    resetPasswordMock.mockRejectedValue(new ApiError(400, 'Contraseña débil'));
    mockRouteParams = { token: 'token-valido' };

    const { getByTestId, getByText } = await renderWithProviders(<ResetPasswordScreen />);
    await completarNuevaContrasena(getByTestId);
    await fireEvent.press(getByTestId('reset-password-submit'));

    await waitFor(() => {
      expect(getByText('La contraseña no cumple los requisitos mínimos.')).toBeTruthy();
    });
  });
});
