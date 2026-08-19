import { useQuery } from '@tanstack/react-query';

import { obtenerSuscripcion } from '../api/subscriptionsApi';

export function useSubscriptionByUserId(usuarioId: string) {
  return useQuery({
    queryKey: ['subscriptions', usuarioId],
    queryFn: () => obtenerSuscripcion(usuarioId),
    enabled: !!usuarioId,
  });
}
