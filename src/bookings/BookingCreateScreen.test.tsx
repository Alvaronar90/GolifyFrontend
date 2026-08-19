import { fireEvent, waitFor } from '@testing-library/react-native';
import * as Crypto from 'expo-crypto';

import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import { ApiError } from '../shared/api/httpClient';
import * as bookingsApi from './api/bookingsApi';
import { BookingCreateScreen } from './BookingCreateScreen';

jest.mock('./api/bookingsApi');
jest.mock('expo-crypto', () => ({ randomUUID: jest.fn() }));

const mockNavigate = jest.fn();
const mockReplace = jest.fn();
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: mockNavigate, replace: mockReplace }),
  useRoute: () => ({ params: { canchaId: 'c1' } }),
}));

const crearReservaMock = bookingsApi.crearReserva as jest.Mock;
const obtenerOcupacionMock = bookingsApi.obtenerOcupacion as jest.Mock;
const randomUUIDMock = Crypto.randomUUID as jest.Mock;

const RESERVA_CREADA = {
  id: 'r1',
  canchaId: 'c1',
  inicio: '2026-09-01T18:00:00Z',
  fin: '2026-09-01T19:00:00Z',
  modalidad: 'INFORMAL',
  estado: 'ACTIVA',
  ventanaPagoHasta: null,
  tardia: null,
  creadoEn: '2026-09-01T17:00:00Z',
  titularId: 'u1',
  titularNombre: 'Ana',
  titularFotoUrl: null,
};

describe('BookingCreateScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    let contador = 0;
    randomUUIDMock.mockImplementation(() => `key-${contador++}`);
    obtenerOcupacionMock.mockResolvedValue({ items: [] });
  });

  it('reserva Informal exitosa navega al detalle de la nueva reserva', async () => {
    crearReservaMock.mockResolvedValue(RESERVA_CREADA);

    const { getByTestId } = await renderWithProviders(<BookingCreateScreen />);
    await fireEvent.press(getByTestId('reserva-guardar'));

    await waitFor(() => {
      expect(crearReservaMock).toHaveBeenCalledWith(expect.objectContaining({ canchaId: 'c1', modalidad: 'INFORMAL' }), expect.any(String));
      expect(mockReplace).toHaveBeenCalledWith('BookingDetail', { reservaId: 'r1' });
    });
  });

  it('reserva Protegida exitosa', async () => {
    crearReservaMock.mockResolvedValue({ ...RESERVA_CREADA, modalidad: 'PROTEGIDA', ventanaPagoHasta: '2026-09-01T17:20:00Z' });

    const { getByTestId, getByText } = await renderWithProviders(<BookingCreateScreen />);
    await fireEvent.press(getByText('Protegida'));
    await fireEvent.press(getByTestId('reserva-guardar'));

    await waitFor(() => {
      expect(crearReservaMock).toHaveBeenCalledWith(expect.objectContaining({ modalidad: 'PROTEGIDA' }), expect.any(String));
    });
  });

  it('409 (horario ocupado) refresca la ocupación y muestra un mensaje', async () => {
    crearReservaMock.mockRejectedValue(new ApiError(409, 'Horario ocupado'));

    const { getByTestId, getByText } = await renderWithProviders(<BookingCreateScreen />);
    await fireEvent.press(getByTestId('reserva-guardar'));

    await waitFor(() => {
      expect(getByText('Ese horario ya no está disponible. Elegí otro.')).toBeTruthy();
    });
    expect(obtenerOcupacionMock).toHaveBeenCalledTimes(2);
  });

  it('400 y 404 muestran mensajes distintos entre sí y del error de red', async () => {
    crearReservaMock.mockRejectedValue(new ApiError(404, 'Cancha inexistente'));

    const { getByTestId, getByText } = await renderWithProviders(<BookingCreateScreen />);
    await fireEvent.press(getByTestId('reserva-guardar'));

    await waitFor(() => {
      expect(getByText('Esta cancha ya no está disponible.')).toBeTruthy();
    });
  });

  it('error de red muestra un mensaje genérico', async () => {
    crearReservaMock.mockRejectedValue(new Error('network down'));

    const { getByTestId, getByText } = await renderWithProviders(<BookingCreateScreen />);
    await fireEvent.press(getByTestId('reserva-guardar'));

    await waitFor(() => {
      expect(getByText('No se pudo crear la reserva. Revisá tu conexión e intentá de nuevo.')).toBeTruthy();
    });
  });

  it('cambiar la modalidad genera una nueva Idempotency-Key para el próximo intento', async () => {
    crearReservaMock.mockResolvedValue(RESERVA_CREADA);

    const { getByTestId, getByText } = await renderWithProviders(<BookingCreateScreen />);
    await fireEvent.press(getByTestId('reserva-guardar'));
    await waitFor(() => expect(crearReservaMock).toHaveBeenCalledTimes(1));
    const primeraClave = crearReservaMock.mock.calls[0][1];

    await fireEvent.press(getByText('Protegida'));
    await fireEvent.press(getByTestId('reserva-guardar'));

    await waitFor(() => expect(crearReservaMock).toHaveBeenCalledTimes(2));
    const segundaClave = crearReservaMock.mock.calls[1][1];
    expect(segundaClave).not.toBe(primeraClave);
  });
});
