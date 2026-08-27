import { fireEvent, waitFor } from '@testing-library/react-native';

import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import * as courtsApi from './api/courtsApi';
import { CourtOwnerApplicationsAdminScreen } from './CourtOwnerApplicationsAdminScreen';

jest.mock('./api/courtsApi');

const listarSolicitudesDuenoMock = courtsApi.listarSolicitudesDueno as jest.Mock;
const aprobarSolicitudDuenoMock = courtsApi.aprobarSolicitudDueno as jest.Mock;
const rechazarSolicitudDuenoMock = courtsApi.rechazarSolicitudDueno as jest.Mock;

const SOLICITUD = {
  usuarioId: 'u1',
  estado: 'PENDIENTE' as const,
  creadoEn: '2026-01-01T00:00:00Z',
  nombre: 'Ana Dueña',
  fotoUrl: null,
};

describe('CourtOwnerApplicationsAdminScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('lista las solicitudes pendientes', async () => {
    listarSolicitudesDuenoMock.mockResolvedValue({ items: [SOLICITUD] });

    const { getByText } = await renderWithProviders(<CourtOwnerApplicationsAdminScreen />);

    await waitFor(() => {
      expect(listarSolicitudesDuenoMock).toHaveBeenCalledWith('PENDIENTE');
      expect(getByText('Ana Dueña')).toBeTruthy();
    });
  });

  it('sin solicitudes pendientes muestra un estado vacío', async () => {
    listarSolicitudesDuenoMock.mockResolvedValue({ items: [] });

    const { getByTestId } = await renderWithProviders(<CourtOwnerApplicationsAdminScreen />);

    await waitFor(() => expect(getByTestId('solicitudes-dueno-vacio')).toBeTruthy());
  });

  it('aprobar una solicitud llama al endpoint correspondiente', async () => {
    listarSolicitudesDuenoMock.mockResolvedValue({ items: [SOLICITUD] });
    aprobarSolicitudDuenoMock.mockResolvedValue(undefined);

    const { getByTestId } = await renderWithProviders(<CourtOwnerApplicationsAdminScreen />);
    await waitFor(() => expect(getByTestId('solicitud-dueno-u1-aprobar')).toBeTruthy());

    await fireEvent.press(getByTestId('solicitud-dueno-u1-aprobar'));

    await waitFor(() => expect(aprobarSolicitudDuenoMock).toHaveBeenCalledWith('u1'));
  });

  it('rechazar una solicitud llama al endpoint correspondiente', async () => {
    listarSolicitudesDuenoMock.mockResolvedValue({ items: [SOLICITUD] });
    rechazarSolicitudDuenoMock.mockResolvedValue(undefined);

    const { getByTestId } = await renderWithProviders(<CourtOwnerApplicationsAdminScreen />);
    await waitFor(() => expect(getByTestId('solicitud-dueno-u1-rechazar')).toBeTruthy());

    await fireEvent.press(getByTestId('solicitud-dueno-u1-rechazar'));

    await waitFor(() => expect(rechazarSolicitudDuenoMock).toHaveBeenCalledWith('u1'));
  });

  it('error de red muestra mensaje con opción de reintentar', async () => {
    listarSolicitudesDuenoMock.mockRejectedValue(new Error('network down'));

    const { getByText } = await renderWithProviders(<CourtOwnerApplicationsAdminScreen />);

    await waitFor(() => {
      expect(getByText('Reintentar')).toBeTruthy();
    });
  });
});
