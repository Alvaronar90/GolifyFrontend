import { useInfiniteQuery } from '@tanstack/react-query';

import { obtenerMisReservas } from '../api/bookingsApi';

/** Mismo patrón de cursor que useCourtsSearch de courts. */
export function useMyBookings() {
  return useInfiniteQuery({
    queryKey: ['bookings', 'mine'],
    queryFn: ({ pageParam }) => obtenerMisReservas({ cursor: pageParam ?? undefined }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (ultimaPagina) => ultimaPagina.nextCursor ?? undefined,
  });
}
