import { useInfiniteQuery } from '@tanstack/react-query';

import { obtenerBandeja } from '../api/invitationsApi';
import type { EstadoInvitacion } from '../api/types';

/** Mismo patrón de cursor que useCourtsSearch/useMyBookings/useMatchesSearch. */
export function useInvitationsInbox(estado?: EstadoInvitacion) {
  return useInfiniteQuery({
    queryKey: ['invitations', 'inbox', estado],
    queryFn: ({ pageParam }) => obtenerBandeja({ estado, cursor: pageParam ?? undefined }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (ultimaPagina) => ultimaPagina.siguienteCursor ?? undefined,
  });
}
