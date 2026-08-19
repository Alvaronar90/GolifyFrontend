import { useInfiniteQuery } from '@tanstack/react-query';

import { buscarTorneos } from '../api/tournamentsApi';

/** Mismo patrón de cursor que useTeamsSearch/useCourtsSearch. */
export function useTournamentsSearch(ciudad?: string) {
  return useInfiniteQuery({
    queryKey: ['tournaments', 'search', ciudad],
    queryFn: ({ pageParam }) => buscarTorneos({ ciudad, cursor: pageParam ?? undefined }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (ultimaPagina) => ultimaPagina.siguienteCursor ?? undefined,
  });
}
