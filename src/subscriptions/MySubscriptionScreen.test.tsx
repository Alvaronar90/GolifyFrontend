import { waitFor } from '@testing-library/react-native';

import { useSessionStore } from '../shared/session/sessionStore';
import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import * as subscriptionsApi from './api/subscriptionsApi';
import { MySubscriptionScreen } from './MySubscriptionScreen';

jest.mock('./api/subscriptionsApi');

const obtenerMiSuscripcionMock = subscriptionsApi.obtenerMiSuscripcion as jest.Mock;

const SESION = { accessToken: 'a', refreshToken: 'r', usuarioId: 'u1', rol: 'JUGADOR_BASICO' as const, email: 'ana@test.com', estado: 'ACTIVA' };

describe('MySubscriptionScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    useSessionStore.setState({ sesion: SESION, hidratada: true });
  });

  it('usuario con Premium activo muestra su estado y fecha', async () => {
    obtenerMiSuscripcionMock.mockResolvedValue({ usuarioId: 'u1', tienePremium: true, activadaEn: '2026-08-01T00:00:00Z' });

    const { getByTestId } = await renderWithProviders(<MySubscriptionScreen />);

    await waitFor(() => {
      expect(getByTestId('mi-plan-con-premium')).toBeTruthy();
    });
  });

  it('usuario sin Premium ve el texto de activación manual', async () => {
    obtenerMiSuscripcionMock.mockResolvedValue({ usuarioId: 'u1', tienePremium: false, activadaEn: null });

    const { getByTestId } = await renderWithProviders(<MySubscriptionScreen />);

    await waitFor(() => {
      expect(getByTestId('mi-plan-sin-premium')).toBeTruthy();
    });
  });

  it('error de red muestra mensaje con opción de reintentar', async () => {
    obtenerMiSuscripcionMock.mockRejectedValue(new Error('network down'));

    const { getByText } = await renderWithProviders(<MySubscriptionScreen />);

    await waitFor(() => {
      expect(getByText('No se pudo conectar con el servidor.')).toBeTruthy();
      expect(getByText('Reintentar')).toBeTruthy();
    });
  });
});
