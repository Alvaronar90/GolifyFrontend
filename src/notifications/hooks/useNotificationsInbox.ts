import { useInfiniteQuery } from '@tanstack/react-query';

import { obtenerNotificaciones } from '../api/notificationsApi';

/** Mismo patrón de cursor que useInvitationsInbox/useCourtsSearch. */
export function useNotificationsInbox(leida?: boolean) {
  return useInfiniteQuery({
    queryKey: ['notifications', 'inbox', leida],
    queryFn: ({ pageParam }) => obtenerNotificaciones({ leida, cursor: pageParam ?? undefined }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (ultimaPagina) => ultimaPagina.siguienteCursor ?? undefined,
  });
}
