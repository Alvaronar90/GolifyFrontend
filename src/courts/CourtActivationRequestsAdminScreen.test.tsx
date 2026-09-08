import { fireEvent, waitFor } from '@testing-library/react-native';

import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import * as courtsApi from './api/courtsApi';
import { CourtActivationRequestsAdminScreen } from './CourtActivationRequestsAdminScreen';

jest.mock('./api/courtsApi');

const listarSolicitudesActivacionMock = courtsApi.listarSolicitudesActivacion as jest.Mock;
const aprobarSolicitudActivacionMock = courtsApi.aprobarSolicitudActivacion as jest.Mock;
const rechazarSolicitudActivacionMock = courtsApi.rechazarSolicitudActivacion as jest.Mock;

const SOLICITUD = {
  id: 's1',
  canchaId: 'c1',
  canchaNombre: 'Cancha El Bosque',
  duenoUsuarioId: 'u1',
  duenoNombre: 'Ana Dueña',
  estado: 'PENDIENTE' as const,
  creadoEn: '2026-01-01T00:00:00Z',
};

describe('CourtActivationRequestsAdminScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('lista las solicitudes de activación pendientes', async () => {
    listarSolicitudesActivacionMock.mockResolvedValue({ items: [SOLICITUD], nextCursor: null });

    const { getByText } = await renderWithProviders(<CourtActivationRequestsAdminScreen />);

    await waitFor(() => {
      expect(listarSolicitudesActivacionMock).toHaveBeenCalledWith({ estado: 'PENDIENTE' });
      expect(getByText('Cancha El Bosque')).toBeTruthy();
      expect(getByText('Ana Dueña')).toBeTruthy();
    });
  });

  it('sin solicitudes pendientes muestra un estado vacío', async () => {
    listarSolicitudesActivacionMock.mockResolvedValue({ items: [], nextCursor: null });

    const { getByTestId } = await renderWithProviders(<CourtActivationRequestsAdminScreen />);

    await waitFor(() => expect(getByTestId('solicitudes-activacion-vacio')).toBeTruthy());
  });

  it('aprobar una solicitud llama al endpoint correspondiente', async () => {
    listarSolicitudesActivacionMock.mockResolvedValue({ items: [SOLICITUD], nextCursor: null });
    aprobarSolicitudActivacionMock.mockResolvedValue(undefined);

    const { getByTestId } = await renderWithProviders(<CourtActivationRequestsAdminScreen />);
    await waitFor(() => expect(getByTestId('solicitud-activacion-s1-aprobar')).toBeTruthy());

    await fireEvent.press(getByTestId('solicitud-activacion-s1-aprobar'));

    await waitFor(() => expect(aprobarSolicitudActivacionMock).toHaveBeenCalledWith('s1'));
  });

  it('rechazar una solicitud llama al endpoint correspondiente', async () => {
    listarSolicitudesActivacionMock.mockResolvedValue({ items: [SOLICITUD], nextCursor: null });
    rechazarSolicitudActivacionMock.mockResolvedValue(undefined);

    const { getByTestId } = await renderWithProviders(<CourtActivationRequestsAdminScreen />);
    await waitFor(() => expect(getByTestId('solicitud-activacion-s1-rechazar')).toBeTruthy());

    await fireEvent.press(getByTestId('solicitud-activacion-s1-rechazar'));

    await waitFor(() => expect(rechazarSolicitudActivacionMock).toHaveBeenCalledWith('s1'));
  });

  it('error de red muestra mensaje con opción de reintentar', async () => {
    listarSolicitudesActivacionMock.mockRejectedValue(new Error('network down'));

    const { getByText } = await renderWithProviders(<CourtActivationRequestsAdminScreen />);

    await waitFor(() => {
      expect(getByText('Reintentar')).toBeTruthy();
    });
  });
});
