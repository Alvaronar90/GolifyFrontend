import { useInfiniteQuery } from '@tanstack/react-query';

import { buscarEncuentros } from '../api/matchesApi';
import type { Nivel } from '../api/types';

interface UseMatchesSearchParams {
  fecha?: string;
  nivel?: Nivel;
}

/** Mismo patrón de cursor que useCourtsSearch/useMyBookings. */
export function useMatchesSearch({ fecha, nivel }: UseMatchesSearchParams) {
  return useInfiniteQuery({
    queryKey: ['matches', 'search', fecha, nivel],
    queryFn: ({ pageParam }) => buscarEncuentros({ fecha, nivel, cursor: pageParam ?? undefined }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (ultimaPagina) => ultimaPagina.nextCursor ?? undefined,
  });
}
