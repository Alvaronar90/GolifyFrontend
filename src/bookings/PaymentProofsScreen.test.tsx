import { fireEvent, waitFor } from '@testing-library/react-native';

import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import { ApiError } from '../shared/api/httpClient';
import * as paymentProofsApi from './api/paymentProofsApi';
import { PaymentProofsScreen } from './PaymentProofsScreen';

jest.mock('./api/paymentProofsApi');
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useRoute: () => ({ params: { canchaId: 'c1' } }),
}));

const obtenerComprobantesMock = paymentProofsApi.obtenerComprobantes as jest.Mock;
const confirmarComprobanteMock = paymentProofsApi.confirmarComprobante as jest.Mock;
const rechazarComprobanteMock = paymentProofsApi.rechazarComprobante as jest.Mock;

const COMPROBANTE_1 = {
  id: 'p1',
  reservaId: 'r1',
  medioPago: 'NEQUI',
  referencia: '123',
  estado: 'PENDIENTE',
  creadoEn: '2026-01-01',
  titularId: 'u1',
  titularNombre: 'Ana',
  titularFotoUrl: null,
};

describe('PaymentProofsScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('confirmar un comprobante pendiente lo saca de la lista', async () => {
    obtenerComprobantesMock.mockResolvedValueOnce({ items: [COMPROBANTE_1] }).mockResolvedValue({ items: [] });
    confirmarComprobanteMock.mockResolvedValue({ ...COMPROBANTE_1, estado: 'CONFIRMADO' });

    const { getByTestId } = await renderWithProviders(<PaymentProofsScreen />);
    await waitFor(() => expect(getByTestId('comprobante-confirmar-p1')).toBeTruthy());

    await fireEvent.press(getByTestId('comprobante-confirmar-p1'));

    await waitFor(() => {
      expect(confirmarComprobanteMock).toHaveBeenCalledWith('p1');
      expect(getByTestId('comprobantes-vacio')).toBeTruthy();
    });
  });

  it('rechazar un comprobante pendiente lo saca de la lista', async () => {
    obtenerComprobantesMock.mockResolvedValueOnce({ items: [COMPROBANTE_1] }).mockResolvedValue({ items: [] });
    rechazarComprobanteMock.mockResolvedValue({ ...COMPROBANTE_1, estado: 'RECHAZADO' });

    const { getByTestId } = await renderWithProviders(<PaymentProofsScreen />);
    await waitFor(() => expect(getByTestId('comprobante-rechazar-p1')).toBeTruthy());

    await fireEvent.press(getByTestId('comprobante-rechazar-p1'));

    await waitFor(() => {
      expect(rechazarComprobanteMock).toHaveBeenCalledWith('p1');
      expect(getByTestId('comprobantes-vacio')).toBeTruthy();
    });
  });

  it('titular sin perfil completado muestra un estado por defecto', async () => {
    obtenerComprobantesMock.mockResolvedValue({ items: [{ ...COMPROBANTE_1, titularNombre: null, titularFotoUrl: null }] });

    const { getByText } = await renderWithProviders(<PaymentProofsScreen />);

    await waitFor(() => {
      expect(getByText('Jugador sin perfil completado')).toBeTruthy();
    });
  });

  it('409 al confirmar muestra un mensaje y refresca la lista', async () => {
    obtenerComprobantesMock.mockResolvedValue({ items: [COMPROBANTE_1] });
    confirmarComprobanteMock.mockRejectedValue(new ApiError(409, 'Reserva no vigente'));

    const { getByTestId, getByText } = await renderWithProviders(<PaymentProofsScreen />);
    await waitFor(() => expect(getByTestId('comprobante-confirmar-p1')).toBeTruthy());

    await fireEvent.press(getByTestId('comprobante-confirmar-p1'));

    await waitFor(() => {
      expect(getByText('Esa reserva ya cambió de estado. La lista se actualizó.')).toBeTruthy();
    });
    expect(obtenerComprobantesMock).toHaveBeenCalledTimes(2);
  });

  it('error de red muestra mensaje con opción de reintentar', async () => {
    obtenerComprobantesMock.mockRejectedValue(new Error('network down'));

    const { getByText } = await renderWithProviders(<PaymentProofsScreen />);

    await waitFor(() => {
      expect(getByText('No se pudo conectar con el servidor.')).toBeTruthy();
      expect(getByText('Reintentar')).toBeTruthy();
    });
  });
});
