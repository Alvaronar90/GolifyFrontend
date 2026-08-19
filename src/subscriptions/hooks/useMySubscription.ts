import { useQuery } from '@tanstack/react-query';

import { useSessionStore } from '../../shared/session/sessionStore';
import { obtenerMiSuscripcion } from '../api/subscriptionsApi';

export function useMySubscription() {
  const sesion = useSessionStore((state) => state.sesion);

  return useQuery({
    queryKey: ['subscriptions', 'me'],
    queryFn: obtenerMiSuscripcion,
    enabled: !!sesion,
  });
}
