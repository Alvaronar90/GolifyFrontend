import { fireEvent, waitFor } from '@testing-library/react-native';

import { ApiError } from '../shared/api/httpClient';
import { useSessionStore } from '../shared/session/sessionStore';
import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import * as courtsApi from './api/courtsApi';
import { MyCourtsScreen } from './MyCourtsScreen';

jest.mock('./api/courtsApi');
const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: mockNavigate }),
}));

const obtenerMisCanchasMock = courtsApi.obtenerMisCanchas as jest.Mock;
const cambiarEstadoCanchaMock = courtsApi.cambiarEstadoCancha as jest.Mock;
const obtenerMiSolicitudDuenoMock = courtsApi.obtenerMiSolicitudDueno as jest.Mock;
const enviarSolicitudDuenoMock = courtsApi.enviarSolicitudDueno as jest.Mock;
const obtenerMiSolicitudActivacionMock = courtsApi.obtenerMiSolicitudActivacion as jest.Mock;
const enviarSolicitudActivacionMock = courtsApi.enviarSolicitudActivacion as jest.Mock;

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

const CANCHA_INACTIVA = { ...CANCHA_ACTIVA, id: 'c2', estado: 'INACTIVA' as const };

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

  it('las acciones de la card son íconos con su nombre como etiqueta accesible', async () => {
    obtenerMisCanchasMock.mockResolvedValue({ items: [CANCHA_ACTIVA] });

    const { getByLabelText, queryByText } = await renderWithProviders(<MyCourtsScreen />);

    await waitFor(() => expect(getByLabelText('Editar')).toBeTruthy());
    for (const etiqueta of ['Disponibilidad', 'Medios de pago', 'Comprobantes', 'Desactivar']) {
      expect(getByLabelText(etiqueta)).toBeTruthy();
    }
    // El nombre no se muestra como texto fijo: solo aparece en el tooltip al pasar/mantener presionado.
    expect(queryByText('Medios de pago')).toBeNull();
  });

  it('dueño sin canchas ve un estado vacío con acción para registrar', async () => {
    obtenerMisCanchasMock.mockResolvedValue({ items: [] });

    const { getByTestId } = await renderWithProviders(<MyCourtsScreen />);

    await waitFor(() => {
      expect(getByTestId('mis-canchas-vacio')).toBeTruthy();
    });
  });

  it('el botón "Disponibilidad" navega con el canchaId correcto', async () => {
    obtenerMisCanchasMock.mockResolvedValue({ items: [CANCHA_ACTIVA] });

    const { getByTestId } = await renderWithProviders(<MyCourtsScreen />);
    await waitFor(() => expect(getByTestId('cancha-mia-disponibilidad-c1')).toBeTruthy());

    await fireEvent.press(getByTestId('cancha-mia-disponibilidad-c1'));

    expect(mockNavigate).toHaveBeenCalledWith('CourtAvailability', { canchaId: 'c1' });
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

  it('cancha inactiva sin solicitud muestra el botón de solicitar activación', async () => {
    obtenerMisCanchasMock.mockResolvedValue({ items: [CANCHA_INACTIVA] });
    obtenerMiSolicitudActivacionMock.mockRejectedValue(new ApiError(404, 'No existe solicitud'));
    enviarSolicitudActivacionMock.mockResolvedValue({ id: 's1', canchaId: 'c2', estado: 'PENDIENTE', creadoEn: '2026-01-01T00:00:00Z' });

    const { getByTestId } = await renderWithProviders(<MyCourtsScreen />);
    await waitFor(() => expect(getByTestId('cancha-mia-solicitar-activacion-c2')).toBeTruthy());

    await fireEvent.press(getByTestId('cancha-mia-solicitar-activacion-c2'));

    await waitFor(() => expect(enviarSolicitudActivacionMock).toHaveBeenCalled());
  });

  it('cancha inactiva con solicitud pendiente muestra "En revisión" sin acción', async () => {
    obtenerMisCanchasMock.mockResolvedValue({ items: [CANCHA_INACTIVA] });
    obtenerMiSolicitudActivacionMock.mockResolvedValue({ id: 's1', canchaId: 'c2', estado: 'PENDIENTE', creadoEn: '2026-01-01T00:00:00Z' });

    const { getByTestId } = await renderWithProviders(<MyCourtsScreen />);

    await waitFor(() => expect(getByTestId('cancha-mia-activacion-pendiente-c2')).toBeTruthy());
    expect(getByTestId('cancha-mia-activacion-pendiente-c2').props.accessibilityState?.disabled).toBe(true);
  });

  it('cancha inactiva con solicitud rechazada permite reenviarla', async () => {
    obtenerMisCanchasMock.mockResolvedValue({ items: [CANCHA_INACTIVA] });
    obtenerMiSolicitudActivacionMock.mockResolvedValue({ id: 's1', canchaId: 'c2', estado: 'RECHAZADO', creadoEn: '2026-01-01T00:00:00Z' });
    enviarSolicitudActivacionMock.mockResolvedValue({ id: 's2', canchaId: 'c2', estado: 'PENDIENTE', creadoEn: '2026-01-02T00:00:00Z' });

    const { getByTestId, getByLabelText } = await renderWithProviders(<MyCourtsScreen />);
    await waitFor(() => expect(getByTestId('cancha-mia-solicitar-activacion-c2')).toBeTruthy());
    expect(getByLabelText('Reenviar solicitud')).toBeTruthy();

    await fireEvent.press(getByTestId('cancha-mia-solicitar-activacion-c2'));

    await waitFor(() => expect(enviarSolicitudActivacionMock).toHaveBeenCalled());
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
