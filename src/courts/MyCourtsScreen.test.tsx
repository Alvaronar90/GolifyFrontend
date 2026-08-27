import { fireEvent, waitFor } from '@testing-library/react-native';

import { ApiError } from '../shared/api/httpClient';
import { useSessionStore } from '../shared/session/sessionStore';
import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import * as courtsApi from './api/courtsApi';
import { MyCourtsScreen } from './MyCourtsScreen';

jest.mock('./api/courtsApi');
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: jest.fn() }),
}));

const obtenerMisCanchasMock = courtsApi.obtenerMisCanchas as jest.Mock;
const cambiarEstadoCanchaMock = courtsApi.cambiarEstadoCancha as jest.Mock;
const obtenerMiSolicitudDuenoMock = courtsApi.obtenerMiSolicitudDueno as jest.Mock;
const enviarSolicitudDuenoMock = courtsApi.enviarSolicitudDueno as jest.Mock;

const SESION_DUENO = {
  accessToken: 'a.b.c',
  refreshToken: 'r',
  usuarioId: 'u1',
  rol: 'DUENO_CANCHA' as const,
  email: 'dueno@test.com',
  estado: 'ACTIVA',
};

const CANCHA_ACTIVA = {
  id: 'c1',
  nombre: 'Cancha El Bosque',
  descripcion: null,
  direccion: 'Calle 1',
  departamentoId: 81,
  departamentoNombre: 'Nariño',
  municipioId: 2874,
  municipioNombre: 'Pasto',
  estado: 'ACTIVA',
  creadoEn: '2026-01-01T00:00:00Z',
  duenoUsuarioId: 'u1',
  duenoNombre: 'Dueño',
  duenoFotoUrl: null,
};

describe('MyCourtsScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    useSessionStore.setState({ sesion: SESION_DUENO, hidratada: true });
    obtenerMiSolicitudDuenoMock.mockResolvedValue({ estado: 'APROBADO', creadoEn: '2026-01-01T00:00:00Z' });
  });

  it('muestra las canchas propias con su estado', async () => {
    obtenerMisCanchasMock.mockResolvedValue({ items: [CANCHA_ACTIVA] });

    const { getByText } = await renderWithProviders(<MyCourtsScreen />);

    await waitFor(() => {
      expect(getByText('Cancha El Bosque')).toBeTruthy();
      expect(getByText('Activa')).toBeTruthy();
    });
  });

  it('dueño sin canchas ve un estado vacío con acción para registrar', async () => {
    obtenerMisCanchasMock.mockResolvedValue({ items: [] });

    const { getByTestId } = await renderWithProviders(<MyCourtsScreen />);

    await waitFor(() => {
      expect(getByTestId('mis-canchas-vacio')).toBeTruthy();
    });
  });

  it('desactivar una cancha activa actualiza el estado mostrado', async () => {
    obtenerMisCanchasMock
      .mockResolvedValueOnce({ items: [CANCHA_ACTIVA] })
      .mockResolvedValue({ items: [{ ...CANCHA_ACTIVA, estado: 'INACTIVA' }] });
    cambiarEstadoCanchaMock.mockResolvedValue({ ...CANCHA_ACTIVA, estado: 'INACTIVA' });

    const { getByTestId, getByText } = await renderWithProviders(<MyCourtsScreen />);
    await waitFor(() => expect(getByTestId('cancha-mia-toggle-c1')).toBeTruthy());

    await fireEvent.press(getByTestId('cancha-mia-toggle-c1'));

    await waitFor(() => {
      expect(cambiarEstadoCanchaMock).toHaveBeenCalledWith('c1', 'INACTIVA');
      expect(getByText('Inactiva')).toBeTruthy();
    });
  });

  it('error de red muestra mensaje con opción de reintentar', async () => {
    obtenerMisCanchasMock.mockRejectedValue(new Error('network down'));

    const { getByText } = await renderWithProviders(<MyCourtsScreen />);

    await waitFor(() => {
      expect(getByText('No se pudo conectar con el servidor.')).toBeTruthy();
      expect(getByText('Reintentar')).toBeTruthy();
    });
  });

  it('sin ninguna solicitud enviada muestra el botón de envío manual', async () => {
    obtenerMiSolicitudDuenoMock.mockRejectedValue(new ApiError(404, 'No existe solicitud'));
    enviarSolicitudDuenoMock.mockResolvedValue({ estado: 'PENDIENTE', creadoEn: '2026-01-01T00:00:00Z' });

    const { getByTestId } = await renderWithProviders(<MyCourtsScreen />);

    await waitFor(() => expect(getByTestId('solicitud-dueno-ausente')).toBeTruthy());
    await fireEvent.press(getByTestId('solicitud-dueno-ausente-boton'));

    await waitFor(() => expect(enviarSolicitudDuenoMock).toHaveBeenCalled());
  });

  it('solicitud pendiente muestra el mensaje de espera sin acceso al panel', async () => {
    obtenerMiSolicitudDuenoMock.mockResolvedValue({ estado: 'PENDIENTE', creadoEn: '2026-01-01T00:00:00Z' });

    const { getByTestId, queryByTestId } = await renderWithProviders(<MyCourtsScreen />);

    await waitFor(() => expect(getByTestId('solicitud-dueno-pendiente')).toBeTruthy());
    expect(queryByTestId('mis-canchas-registrar')).toBeNull();
    expect(obtenerMisCanchasMock).not.toHaveBeenCalled();
  });

  it('solicitud rechazada permite reenviarla', async () => {
    obtenerMiSolicitudDuenoMock.mockResolvedValue({ estado: 'RECHAZADO', creadoEn: '2026-01-01T00:00:00Z' });
    enviarSolicitudDuenoMock.mockResolvedValue({ estado: 'PENDIENTE', creadoEn: '2026-01-01T00:00:00Z' });

    const { getByTestId } = await renderWithProviders(<MyCourtsScreen />);

    await waitFor(() => expect(getByTestId('solicitud-dueno-rechazada')).toBeTruthy());
    await fireEvent.press(getByTestId('solicitud-dueno-rechazada-boton'));

    await waitFor(() => expect(enviarSolicitudDuenoMock).toHaveBeenCalled());
  });
});
