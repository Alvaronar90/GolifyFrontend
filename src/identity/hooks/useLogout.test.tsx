import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { useSessionStore } from '../../shared/session/sessionStore';
import * as notificationsApi from '../../notifications/api/notificationsApi';
import * as authApi from '../api/authApi';
import { useLogout } from './useLogout';

jest.mock('../api/authApi');
jest.mock('../../notifications/api/notificationsApi');

const logoutMock = authApi.logout as jest.Mock;
const darDeBajaDispositivoMock = notificationsApi.darDeBajaDispositivo as jest.Mock;

function wrapper({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

describe('useLogout', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    logoutMock.mockResolvedValue(undefined);
    useSessionStore.setState({ sesion: { accessToken: 'a', refreshToken: 'r', usuarioId: 'u1', rol: 'JUGADOR_BASICO', email: null, estado: null }, hidratada: true, dispositivoToken: null });
  });

  it('da de baja el dispositivo cuando había uno registrado', async () => {
    darDeBajaDispositivoMock.mockResolvedValue({ ok: true });
    useSessionStore.setState({ dispositivoToken: 'token-123' });

    const { result } = await renderHook(() => useLogout(), { wrapper });
    result.current.mutate();

    await waitFor(() => {
      expect(darDeBajaDispositivoMock).toHaveBeenCalledWith('token-123');
      expect(useSessionStore.getState().sesion).toBeNull();
    });
  });

  it('sin token registrado no intenta dar de baja ningún dispositivo', async () => {
    const { result } = await renderHook(() => useLogout(), { wrapper });
    result.current.mutate();

    await waitFor(() => {
      expect(useSessionStore.getState().sesion).toBeNull();
    });
    expect(darDeBajaDispositivoMock).not.toHaveBeenCalled();
  });

  it('un fallo al dar de baja el dispositivo no impide que el logout local se complete', async () => {
    darDeBajaDispositivoMock.mockRejectedValue(new Error('network down'));
    useSessionStore.setState({ dispositivoToken: 'token-123' });

    const { result } = await renderHook(() => useLogout(), { wrapper });
    result.current.mutate();

    await waitFor(() => {
      expect(useSessionStore.getState().sesion).toBeNull();
    });
  });

  it('el logout local se completa incluso si la llamada de logout al backend falla', async () => {
    logoutMock.mockRejectedValue(new Error('network down'));

    const { result } = await renderHook(() => useLogout(), { wrapper });
    result.current.mutate();

    await waitFor(() => {
      expect(useSessionStore.getState().sesion).toBeNull();
    });
  });
});
