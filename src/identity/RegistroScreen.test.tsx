import { fireEvent, waitFor } from '@testing-library/react-native';

import { ApiError } from '../shared/api/httpClient';
import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import * as authApi from './api/authApi';
import { RegistroScreen } from './RegistroScreen';

jest.mock('./api/authApi');
jest.mock('@react-native-community/datetimepicker', () => {
  // jest.mock() se hoistea por encima de los imports: el factory no puede referenciar el `React`
  // importado arriba, así que necesita su propio require().
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const React = require('react');
  return function MockDateTimePicker(props: { onChange: (evento: unknown, fecha: Date) => void }) {
    React.useEffect(() => {
      props.onChange({ type: 'set' }, new Date(2000, 0, 1));
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    return null;
  };
});

const registrarMock = authApi.registrar as jest.Mock;
const loginMock = authApi.login as jest.Mock;

async function completarFormulario(getByTestId: (id: string) => any) {
  await fireEvent.changeText(getByTestId('registro-email'), 'nuevo@test.com');
  await fireEvent.changeText(getByTestId('registro-password'), 'password123');
  await fireEvent.press(getByTestId('registro-fecha'));
}

describe('RegistroScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('registro exitoso dispara login automático con las mismas credenciales', async () => {
    registrarMock.mockResolvedValue({ id: 'u1', email: 'nuevo@test.com', rol: 'JUGADOR_BASICO', estado: 'ACTIVA' });
    loginMock.mockResolvedValue({ accessToken: 'a.b.c', refreshToken: 'r', expiresInSeconds: 900 });

    const { getByTestId } = await renderWithProviders(<RegistroScreen />);
    await completarFormulario(getByTestId);
    await fireEvent.press(getByTestId('registro-submit'));

    await waitFor(() => {
      expect(registrarMock).toHaveBeenCalledWith(
        expect.objectContaining({ email: 'nuevo@test.com', password: 'password123', rol: 'JUGADOR_BASICO' }),
      );
      expect(loginMock).toHaveBeenCalledWith({ email: 'nuevo@test.com', password: 'password123' });
    });
  });

  it('validación de cliente bloquea el envío con datos inválidos sin llamar a la API', async () => {
    const { getByTestId } = await renderWithProviders(<RegistroScreen />);

    await fireEvent.press(getByTestId('registro-submit'));

    await waitFor(() => {
      expect(registrarMock).not.toHaveBeenCalled();
    });
  });

  it('email ya registrado muestra el mensaje específico sin perder los datos escritos', async () => {
    registrarMock.mockRejectedValue(new ApiError(409, 'Email ya registrado'));

    const { getByTestId, getByText } = await renderWithProviders(<RegistroScreen />);
    await completarFormulario(getByTestId);
    await fireEvent.press(getByTestId('registro-submit'));

    await waitFor(() => {
      expect(getByText('El email nuevo@test.com ya está registrado.')).toBeTruthy();
    });
    expect(getByTestId('registro-email').props.value).toBe('nuevo@test.com');
  });
});
