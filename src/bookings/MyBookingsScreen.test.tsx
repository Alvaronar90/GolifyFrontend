import { fireEvent, waitFor } from '@testing-library/react-native';

import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import * as bookingsApi from './api/bookingsApi';
import { MyBookingsScreen } from './MyBookingsScreen';

jest.mock('./api/bookingsApi');
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: jest.fn() }),
}));

const obtenerMisReservasMock = bookingsApi.obtenerMisReservas as jest.Mock;

const RESERVA_1 = {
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

const RESERVA_2 = { ...RESERVA_1, id: 'r2' };

describe('MyBookingsScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('muestra las reservas del historial', async () => {
    obtenerMisReservasMock.mockResolvedValue({ items: [RESERVA_1], nextCursor: null });

    const { getByTestId } = await renderWithProviders(<MyBookingsScreen />);

    await waitFor(() => {
      expect(getByTestId('reserva-item-r1')).toBeTruthy();
    });
  });

  it('cargar más agrega la siguiente página', async () => {
    obtenerMisReservasMock
      .mockResolvedValueOnce({ items: [RESERVA_1], nextCursor: 'cursor-2' })
      .mockResolvedValueOnce({ items: [RESERVA_2], nextCursor: null });

    const { getByTestId } = await renderWithProviders(<MyBookingsScreen />);
    await waitFor(() => expect(getByTestId('reservas-cargar-mas')).toBeTruthy());

    await fireEvent.press(getByTestId('reservas-cargar-mas'));

    await waitFor(() => {
      expect(getByTestId('reserva-item-r1')).toBeTruthy();
      expect(getByTestId('reserva-item-r2')).toBeTruthy();
    });
  });

  it('historial vacío muestra un estado explícito', async () => {
    obtenerMisReservasMock.mockResolvedValue({ items: [], nextCursor: null });

    const { getByTestId } = await renderWithProviders(<MyBookingsScreen />);

    await waitFor(() => {
      expect(getByTestId('reservas-vacio')).toBeTruthy();
    });
  });

  it('error de red muestra mensaje con opción de reintentar', async () => {
    obtenerMisReservasMock.mockRejectedValue(new Error('network down'));

    const { getByText } = await renderWithProviders(<MyBookingsScreen />);

    await waitFor(() => {
      expect(getByText('No se pudo conectar con el servidor.')).toBeTruthy();
      expect(getByText('Reintentar')).toBeTruthy();
    });
  });
});
