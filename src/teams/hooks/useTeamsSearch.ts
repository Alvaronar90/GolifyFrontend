import { useInfiniteQuery } from '@tanstack/react-query';

import { buscarEquipos } from '../api/teamsApi';

/** Mismo patrón de cursor que useCourtsSearch/useMyBookings/useMatchesSearch. */
export function useTeamsSearch(ciudad?: string) {
  return useInfiniteQuery({
    queryKey: ['teams', 'search', ciudad],
    queryFn: ({ pageParam }) => buscarEquipos({ ciudad, cursor: pageParam ?? undefined }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (ultimaPagina) => ultimaPagina.siguienteCursor ?? undefined,
  });
}
