import { fireEvent, waitFor } from '@testing-library/react-native';

import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import * as notificationsApi from './api/notificationsApi';
import { NotificationsInboxScreen } from './NotificationsInboxScreen';

jest.mock('./api/notificationsApi');

const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: mockNavigate }),
}));

const obtenerNotificacionesMock = notificationsApi.obtenerNotificaciones as jest.Mock;
const marcarLeidaMock = notificationsApi.marcarLeida as jest.Mock;

const NOTIFICACION_ENCUENTRO = {
  id: 'n1',
  usuarioId: 'u1',
  tipo: 'ENCUENTRO_CANCELADO' as const,
  mensaje: 'Tu encuentro fue cancelado',
  referenciaId: 'e1',
  leida: false,
  creadoEn: '2026-08-19T10:00:00Z',
};

describe('NotificationsInboxScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('muestra las notificaciones recibidas', async () => {
    obtenerNotificacionesMock.mockResolvedValue({ items: [NOTIFICACION_ENCUENTRO], siguienteCursor: null });

    const { getByTestId, getByText } = await renderWithProviders(<NotificationsInboxScreen />);

    await waitFor(() => {
      expect(getByTestId('notificacion-n1')).toBeTruthy();
      expect(getByText('Tu encuentro fue cancelado')).toBeTruthy();
      expect(getByTestId('notificacion-n1-no-leida')).toBeTruthy();
    });
  });

  it('filtro por no leídas consulta con leida=false', async () => {
    obtenerNotificacionesMock.mockResolvedValue({ items: [], siguienteCursor: null });

    const { getByTestId, getByText } = await renderWithProviders(<NotificationsInboxScreen />);
    await waitFor(() => expect(obtenerNotificacionesMock).toHaveBeenCalledWith({ leida: undefined, cursor: undefined }));

    await fireEvent.press(getByTestId('notificaciones-filtro'));
    await fireEvent.press(getByText('No leídas'));

    await waitFor(() => {
      expect(obtenerNotificacionesMock).toHaveBeenCalledWith({ leida: false, cursor: undefined });
    });
  });

  it('cargar más resultados', async () => {
    obtenerNotificacionesMock
      .mockResolvedValueOnce({ items: [NOTIFICACION_ENCUENTRO], siguienteCursor: 'cursor-2' })
      .mockResolvedValueOnce({ items: [{ ...NOTIFICACION_ENCUENTRO, id: 'n2' }], siguienteCursor: null });

    const { getByTestId } = await renderWithProviders(<NotificationsInboxScreen />);
    await waitFor(() => expect(getByTestId('notificaciones-cargar-mas')).toBeTruthy());

    await fireEvent.press(getByTestId('notificaciones-cargar-mas'));

    await waitFor(() => {
      expect(getByTestId('notificacion-n2')).toBeTruthy();
    });
  });

  it('estado vacío cuando no hay notificaciones', async () => {
    obtenerNotificacionesMock.mockResolvedValue({ items: [], siguienteCursor: null });

    const { getByTestId } = await renderWithProviders(<NotificationsInboxScreen />);

    await waitFor(() => {
      expect(getByTestId('notificaciones-vacio')).toBeTruthy();
    });
  });

  it('error de red muestra mensaje con opción de reintentar', async () => {
    obtenerNotificacionesMock.mockRejectedValue(new Error('network down'));

    const { getByText } = await renderWithProviders(<NotificationsInboxScreen />);

    await waitFor(() => {
      expect(getByText('No se pudo conectar con el servidor.')).toBeTruthy();
      expect(getByText('Reintentar')).toBeTruthy();
    });
  });

  it('tocar una notificación no leída la marca como leída y navega a su objetivo', async () => {
    obtenerNotificacionesMock.mockResolvedValue({ items: [NOTIFICACION_ENCUENTRO], siguienteCursor: null });
    marcarLeidaMock.mockResolvedValue({ ...NOTIFICACION_ENCUENTRO, leida: true });

    const { getByTestId } = await renderWithProviders(<NotificationsInboxScreen />);
    await waitFor(() => expect(getByTestId('notificacion-n1')).toBeTruthy());

    await fireEvent.press(getByTestId('notificacion-n1'));

    await waitFor(() => {
      expect(marcarLeidaMock).toHaveBeenCalledWith('n1');
      expect(mockNavigate).toHaveBeenCalledWith('Encuentros', { screen: 'MatchDetail', params: { encuentroId: 'e1' } });
    });
  });

  it('un tipo sin objetivo navegable se marca como leída sin navegar', async () => {
    const notificacionSuscripcion = { ...NOTIFICACION_ENCUENTRO, id: 'n3', tipo: 'SUSCRIPCION_VENCIDA' as const, referenciaId: null };
    obtenerNotificacionesMock.mockResolvedValue({ items: [notificacionSuscripcion], siguienteCursor: null });
    marcarLeidaMock.mockResolvedValue({ ...notificacionSuscripcion, leida: true });

    const { getByTestId } = await renderWithProviders(<NotificationsInboxScreen />);
    await waitFor(() => expect(getByTestId('notificacion-n3')).toBeTruthy());

    await fireEvent.press(getByTestId('notificacion-n3'));

    await waitFor(() => {
      expect(marcarLeidaMock).toHaveBeenCalledWith('n3');
    });
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it('tocar una notificación ya leída navega sin volver a llamar al backend', async () => {
    const notificacionLeida = { ...NOTIFICACION_ENCUENTRO, leida: true };
    obtenerNotificacionesMock.mockResolvedValue({ items: [notificacionLeida], siguienteCursor: null });

    const { getByTestId } = await renderWithProviders(<NotificationsInboxScreen />);
    await waitFor(() => expect(getByTestId('notificacion-n1')).toBeTruthy());

    await fireEvent.press(getByTestId('notificacion-n1'));

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('Encuentros', { screen: 'MatchDetail', params: { encuentroId: 'e1' } });
    });
    expect(marcarLeidaMock).not.toHaveBeenCalled();
  });
});
