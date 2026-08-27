import { fireEvent, waitFor } from '@testing-library/react-native';

import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import * as authApi from './api/authApi';
import { ForgotPasswordScreen } from './ForgotPasswordScreen';

jest.mock('./api/authApi');
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: jest.fn() }),
}));

const forgotPasswordMock = authApi.forgotPassword as jest.Mock;

describe('ForgotPasswordScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('envío exitoso muestra el mensaje genérico de éxito', async () => {
    forgotPasswordMock.mockResolvedValue(undefined);

    const { getByTestId, getByText } = await renderWithProviders(<ForgotPasswordScreen />);
    await fireEvent.changeText(getByTestId('forgot-password-email'), 'jugador@test.com');
    await fireEvent.press(getByTestId('forgot-password-submit'));

    await waitFor(() => {
      expect(forgotPasswordMock).toHaveBeenCalledWith({ email: 'jugador@test.com' });
      expect(
        getByText('Si existe una cuenta con ese email, te enviamos instrucciones para recuperar tu contraseña.'),
      ).toBeTruthy();
    });
  });

  it('error de red muestra mensaje de conexión y permite reintentar', async () => {
    forgotPasswordMock.mockRejectedValue(new Error('network down'));

    const { getByTestId, getByText } = await renderWithProviders(<ForgotPasswordScreen />);
    await fireEvent.changeText(getByTestId('forgot-password-email'), 'jugador@test.com');
    await fireEvent.press(getByTestId('forgot-password-submit'));

    await waitFor(() => {
      expect(getByText('No se pudo conectar con el servidor. Revisá tu conexión e intentá de nuevo.')).toBeTruthy();
    });
    expect(getByTestId('forgot-password-submit')).toBeTruthy();
  });
});
