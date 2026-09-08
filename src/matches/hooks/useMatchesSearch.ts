import { useInfiniteQuery } from '@tanstack/react-query';

import { buscarEncuentros } from '../api/matchesApi';
import type { Genero, Nivel } from '../api/types';

interface UseMatchesSearchParams {
  fecha?: string;
  nivel?: Nivel;
  genero?: Genero;
}

/** Mismo patrón de cursor que useCourtsSearch/useMyBookings. */
export function useMatchesSearch({ fecha, nivel, genero }: UseMatchesSearchParams) {
  return useInfiniteQuery({
    queryKey: ['matches', 'search', fecha, nivel, genero],
    queryFn: ({ pageParam }) => buscarEncuentros({ fecha, nivel, genero, cursor: pageParam ?? undefined }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (ultimaPagina) => ultimaPagina.nextCursor ?? undefined,
  });
}
