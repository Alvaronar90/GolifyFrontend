import { fireEvent, waitFor } from '@testing-library/react-native';

import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import * as paymentMethodsApi from './api/paymentMethodsApi';
import { PaymentMethodsScreen } from './PaymentMethodsScreen';

jest.mock('./api/paymentMethodsApi');
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useRoute: () => ({ params: { canchaId: 'c1' } }),
}));

const obtenerMediosPagoMock = paymentMethodsApi.obtenerMediosPago as jest.Mock;
const publicarMedioPagoMock = paymentMethodsApi.publicarMedioPago as jest.Mock;
const eliminarMedioPagoMock = paymentMethodsApi.eliminarMedioPago as jest.Mock;

const MEDIO_1 = { id: 'm1', tipo: 'NEQUI', dato: '3001234567', alias: 'Principal' };

describe('PaymentMethodsScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('publicar un medio de pago lo agrega a la lista', async () => {
    obtenerMediosPagoMock.mockResolvedValueOnce({ items: [] }).mockResolvedValue({ items: [MEDIO_1] });
    publicarMedioPagoMock.mockResolvedValue(MEDIO_1);

    const { getByTestId } = await renderWithProviders(<PaymentMethodsScreen />);
    await waitFor(() => expect(getByTestId('medios-vacio')).toBeTruthy());

    await fireEvent.changeText(getByTestId('medio-dato'), '3001234567');
    await fireEvent.press(getByTestId('medio-publicar'));

    await waitFor(() => {
      expect(publicarMedioPagoMock).toHaveBeenCalledWith('c1', { tipo: 'NEQUI', dato: '3001234567', alias: undefined });
      expect(getByTestId('medio-m1')).toBeTruthy();
    });
  });

  it('eliminar un medio de pago lo saca de la lista', async () => {
    obtenerMediosPagoMock.mockResolvedValueOnce({ items: [MEDIO_1] }).mockResolvedValue({ items: [] });
    eliminarMedioPagoMock.mockResolvedValue(undefined);

    const { getByTestId } = await renderWithProviders(<PaymentMethodsScreen />);
    await waitFor(() => expect(getByTestId('medio-eliminar-m1')).toBeTruthy());

    await fireEvent.press(getByTestId('medio-eliminar-m1'));

    await waitFor(() => {
      expect(eliminarMedioPagoMock).toHaveBeenCalledWith('c1', 'm1');
      expect(getByTestId('medios-vacio')).toBeTruthy();
    });
  });

  it('error de red al cargar muestra mensaje con opción de reintentar', async () => {
    obtenerMediosPagoMock.mockRejectedValue(new Error('network down'));

    const { getByText } = await renderWithProviders(<PaymentMethodsScreen />);

    await waitFor(() => {
      expect(getByText('No se pudo conectar con el servidor.')).toBeTruthy();
      expect(getByText('Reintentar')).toBeTruthy();
    });
  });
});
