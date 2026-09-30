import { fireEvent, waitFor } from '@testing-library/react-native';

import { useSessionStore } from '../shared/session/sessionStore';
import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import { ApiError } from '../shared/api/httpClient';
import * as bookingsApi from './api/bookingsApi';
import * as paymentMethodsApi from './api/paymentMethodsApi';
import * as paymentProofsApi from './api/paymentProofsApi';
import { BookingDetailScreen } from './BookingDetailScreen';

jest.mock('./api/bookingsApi');
jest.mock('./api/paymentMethodsApi');
jest.mock('./api/paymentProofsApi');
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: jest.fn() }),
  useRoute: () => ({ params: { reservaId: 'r1' } }),
}));

const obtenerReservaMock = bookingsApi.obtenerReserva as jest.Mock;
const cancelarReservaMock = bookingsApi.cancelarReserva as jest.Mock;
const formalizarReservaMock = bookingsApi.formalizarReserva as jest.Mock;
const declararPagoMock = paymentProofsApi.declararPago as jest.Mock;
const obtenerMediosPagoMock = paymentMethodsApi.obtenerMediosPago as jest.Mock;

function reservaDeSobra(overrides: Partial<Record<string, unknown>> = {}) {
  const enTresHoras = new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString();
  return {
    id: 'r1',
    canchaId: 'c1',
    inicio: enTresHoras,
    fin: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(),
    modalidad: 'INFORMAL',
    estado: 'ACTIVA',
    ventanaPagoHasta: null,
    tardia: null,
    creadoEn: new Date().toISOString(),
    titularId: 'u1',
    titularNombre: 'Ana',
    titularFotoUrl: null,
    ...overrides,
  };
}

describe('BookingDetailScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    obtenerMediosPagoMock.mockResolvedValue({ items: [] });
  });

  it('muestra el detalle de una reserva propia', async () => {
    obtenerReservaMock.mockResolvedValue(reservaDeSobra());

    const { getByTestId } = await renderWithProviders(<BookingDetailScreen />);

    await waitFor(() => {
      expect(getByTestId('reserva-estado')).toBeTruthy();
    });
  });

  it('el titular de una reserva informal puede hacer el pago formal', async () => {
    useSessionStore.setState({
      sesion: { accessToken: 'a', refreshToken: 'r', usuarioId: 'u1', rol: 'JUGADOR_PREMIUM', email: 'ana@test.com', estado: 'ACTIVA' },
      hidratada: true,
    });
    obtenerReservaMock.mockResolvedValue(reservaDeSobra());
    formalizarReservaMock.mockResolvedValue(reservaDeSobra({ modalidad: 'PROTEGIDA' }));

    const { getByTestId } = await renderWithProviders(<BookingDetailScreen />);
    await waitFor(() => expect(getByTestId('reserva-formalizar')).toBeTruthy());

    await fireEvent.press(getByTestId('reserva-formalizar'));

    await waitFor(() => expect(formalizarReservaMock).toHaveBeenCalledWith('r1'));
    useSessionStore.setState({ sesion: null, hidratada: true });
  });

  it('una reserva protegida o ajena no ofrece el pago formal', async () => {
    useSessionStore.setState({
      sesion: { accessToken: 'a', refreshToken: 'r', usuarioId: 'otro', rol: 'JUGADOR_PREMIUM', email: 'b@test.com', estado: 'ACTIVA' },
      hidratada: true,
    });
    obtenerReservaMock.mockResolvedValue(reservaDeSobra());

    const { getByTestId, queryByTestId } = await renderWithProviders(<BookingDetailScreen />);
    await waitFor(() => expect(getByTestId('reserva-estado')).toBeTruthy());

    expect(queryByTestId('reserva-formalizar')).toBeNull();
    useSessionStore.setState({ sesion: null, hidratada: true });
  });

  it('reserva no disponible (404) muestra el estado correspondiente', async () => {
    obtenerReservaMock.mockRejectedValue(new ApiError(404, 'No encontrada'));

    const { getByText } = await renderWithProviders(<BookingDetailScreen />);

    await waitFor(() => {
      expect(getByText('Esta reserva no está disponible.')).toBeTruthy();
    });
  });

  it('reserva Protegida con ventana vigente permite declarar un comprobante', async () => {
    const ventana = new Date(Date.now() + 20 * 60 * 1000).toISOString();
    obtenerReservaMock.mockResolvedValue(reservaDeSobra({ modalidad: 'PROTEGIDA', ventanaPagoHasta: ventana }));
    declararPagoMock.mockResolvedValue({ id: 'p1', reservaId: 'r1', medioPago: 'NEQUI', referencia: '123', estado: 'PENDIENTE', creadoEn: '2026-01-01' });

    const { getByTestId } = await renderWithProviders(<BookingDetailScreen />);
    await waitFor(() => expect(getByTestId('reserva-pago')).toBeTruthy());

    await fireEvent.changeText(getByTestId('reserva-pago-referencia'), '123');
    await fireEvent.press(getByTestId('reserva-pago-declarar'));

    await waitFor(() => {
      expect(declararPagoMock).toHaveBeenCalledWith('r1', { medioPago: 'NEQUI', referencia: '123' });
    });
  });

  it('ventana de pago vencida oculta la opción de pagar', async () => {
    const ventanaVencida = new Date(Date.now() - 60 * 1000).toISOString();
    obtenerReservaMock.mockResolvedValue(reservaDeSobra({ modalidad: 'PROTEGIDA', ventanaPagoHasta: ventanaVencida }));

    const { queryByTestId, getByTestId } = await renderWithProviders(<BookingDetailScreen />);
    await waitFor(() => expect(getByTestId('reserva-estado')).toBeTruthy());

    expect(queryByTestId('reserva-pago')).toBeNull();
  });

  it('cancelación con más de 2 horas de anticipación no advierte tardanza', async () => {
    obtenerReservaMock.mockResolvedValue(reservaDeSobra());
    cancelarReservaMock.mockResolvedValue(reservaDeSobra({ estado: 'CANCELADA_POR_JUGADOR', tardia: false }));

    const { getByTestId, getByText, queryByText } = await renderWithProviders(<BookingDetailScreen />);
    await waitFor(() => expect(getByTestId('reserva-cancelar')).toBeTruthy());

    await fireEvent.press(getByTestId('reserva-cancelar'));

    expect(queryByText(/se marcará como tardía/)).toBeNull();
    expect(getByText('¿Confirmás que querés cancelar esta reserva?')).toBeTruthy();
  });

  it('cancelación con menos de 2 horas de anticipación advierte tardanza antes de confirmar', async () => {
    const enUnaHora = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    obtenerReservaMock.mockResolvedValue(reservaDeSobra({ inicio: enUnaHora }));

    const { getByTestId, getByText } = await renderWithProviders(<BookingDetailScreen />);
    await waitFor(() => expect(getByTestId('reserva-cancelar')).toBeTruthy());

    await fireEvent.press(getByTestId('reserva-cancelar'));

    await waitFor(() => {
      expect(getByText(/se marcará como tardía/)).toBeTruthy();
    });
    expect(cancelarReservaMock).not.toHaveBeenCalled();
  });

  it('409 al cancelar muestra un mensaje explicando que ya no se puede cancelar', async () => {
    obtenerReservaMock.mockResolvedValue(reservaDeSobra());
    cancelarReservaMock.mockRejectedValue(new ApiError(409, 'Ya finalizada'));

    const { getByTestId, getByText } = await renderWithProviders(<BookingDetailScreen />);
    await waitFor(() => expect(getByTestId('reserva-cancelar')).toBeTruthy());

    await fireEvent.press(getByTestId('reserva-cancelar'));
    await fireEvent.press(getByTestId('reserva-confirmar-cancelacion-boton'));

    await waitFor(() => {
      expect(getByText('Esta reserva ya no se puede cancelar.')).toBeTruthy();
    });
  });

  it('error de red al consultar el detalle muestra mensaje con reintento', async () => {
    obtenerReservaMock.mockRejectedValue(new Error('network down'));

    const { getByText } = await renderWithProviders(<BookingDetailScreen />);

    await waitFor(() => {
      expect(getByText('No se pudo conectar con el servidor.')).toBeTruthy();
      expect(getByText('Reintentar')).toBeTruthy();
    });
  });
});
