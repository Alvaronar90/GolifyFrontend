import { fireEvent, waitFor } from '@testing-library/react-native';

import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import { ApiError } from '../shared/api/httpClient';
import * as subscriptionsApi from './api/subscriptionsApi';
import { SubscriptionsAdminScreen } from './SubscriptionsAdminScreen';

jest.mock('./api/subscriptionsApi');

const obtenerSuscripcionMock = subscriptionsApi.obtenerSuscripcion as jest.Mock;
const activarPremiumMock = subscriptionsApi.activarPremium as jest.Mock;
const revocarPremiumMock = subscriptionsApi.revocarPremium as jest.Mock;

async function buscar(getByTestId: (id: string) => any, usuarioId: string) {
  await fireEvent.changeText(getByTestId('admin-usuario-id'), usuarioId);
  await fireEvent.press(getByTestId('admin-buscar'));
}

describe('SubscriptionsAdminScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('buscar y encontrar un usuario sin Premium ofrece activar', async () => {
    obtenerSuscripcionMock.mockResolvedValue({ usuarioId: 'u2', tienePremium: false, activadaEn: null });

    const { getByTestId } = await renderWithProviders(<SubscriptionsAdminScreen />);
    await buscar(getByTestId, 'u2');

    await waitFor(() => {
      expect(getByTestId('admin-activar')).toBeTruthy();
    });
  });

  it('activar Premium exitosamente', async () => {
    obtenerSuscripcionMock.mockResolvedValue({ usuarioId: 'u2', tienePremium: false, activadaEn: null });
    activarPremiumMock.mockResolvedValue({ usuarioId: 'u2', tienePremium: true, activadaEn: '2026-08-01T00:00:00Z' });

    const { getByTestId } = await renderWithProviders(<SubscriptionsAdminScreen />);
    await buscar(getByTestId, 'u2');
    await waitFor(() => expect(getByTestId('admin-activar')).toBeTruthy());

    await fireEvent.press(getByTestId('admin-activar'));

    await waitFor(() => {
      expect(activarPremiumMock).toHaveBeenCalled();
    });
  });

  it('revocar Premium exitosamente', async () => {
    obtenerSuscripcionMock.mockResolvedValue({ usuarioId: 'u2', tienePremium: true, activadaEn: '2026-08-01T00:00:00Z' });
    revocarPremiumMock.mockResolvedValue({ usuarioId: 'u2', tienePremium: false, activadaEn: null });

    const { getByTestId } = await renderWithProviders(<SubscriptionsAdminScreen />);
    await buscar(getByTestId, 'u2');
    await waitFor(() => expect(getByTestId('admin-revocar')).toBeTruthy());

    await fireEvent.press(getByTestId('admin-revocar'));

    await waitFor(() => {
      expect(revocarPremiumMock).toHaveBeenCalled();
    });
  });

  it('409 al activar (rol no elegible) muestra un mensaje específico', async () => {
    obtenerSuscripcionMock.mockResolvedValue({ usuarioId: 'u2', tienePremium: false, activadaEn: null });
    activarPremiumMock.mockRejectedValue(new ApiError(409, 'Rol no elegible'));

    const { getByTestId, getByText } = await renderWithProviders(<SubscriptionsAdminScreen />);
    await buscar(getByTestId, 'u2');
    await waitFor(() => expect(getByTestId('admin-activar')).toBeTruthy());

    await fireEvent.press(getByTestId('admin-activar'));

    await waitFor(() => {
      expect(getByText('No se puede activar Premium para este usuario (rol no elegible o inactivo).')).toBeTruthy();
    });
  });

  it('409 al revocar (sin suscripción activa) muestra un mensaje específico', async () => {
    obtenerSuscripcionMock.mockResolvedValue({ usuarioId: 'u2', tienePremium: true, activadaEn: '2026-08-01T00:00:00Z' });
    revocarPremiumMock.mockRejectedValue(new ApiError(409, 'Sin suscripción activa'));

    const { getByTestId, getByText } = await renderWithProviders(<SubscriptionsAdminScreen />);
    await buscar(getByTestId, 'u2');
    await waitFor(() => expect(getByTestId('admin-revocar')).toBeTruthy());

    await fireEvent.press(getByTestId('admin-revocar'));

    await waitFor(() => {
      expect(getByText('Este usuario no tiene una suscripción activa para revocar.')).toBeTruthy();
    });
  });

  it('404 usuario no encontrado muestra un mensaje específico', async () => {
    obtenerSuscripcionMock.mockRejectedValue(new ApiError(404, 'No encontrado'));

    const { getByTestId, getByText } = await renderWithProviders(<SubscriptionsAdminScreen />);
    await buscar(getByTestId, 'u2');

    await waitFor(() => {
      expect(getByText('No se encontró ese usuario.')).toBeTruthy();
    });
  });

  it('error de red muestra mensaje genérico', async () => {
    obtenerSuscripcionMock.mockRejectedValue(new Error('network down'));

    const { getByTestId, getByText } = await renderWithProviders(<SubscriptionsAdminScreen />);
    await buscar(getByTestId, 'u2');

    await waitFor(() => {
      expect(getByText('No se pudo conectar con el servidor.')).toBeTruthy();
    });
  });
});
