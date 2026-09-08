import { useInfiniteQuery } from '@tanstack/react-query';

import { buscarEncuentrosAdmin } from '../api/adminApi';

export interface FiltrosBusquedaEncuentrosAdmin {
  fecha?: string;
  horaDesde?: string;
  horaHasta?: string;
}

/** Mismo patrón de cursor que useTeamsSearch/useTournamentsSearch. */
export function useAdminMatchesSearch(filtros: FiltrosBusquedaEncuentrosAdmin) {
  return useInfiniteQuery({
    queryKey: ['admin', 'matches', 'search', filtros],
    queryFn: ({ pageParam }) => buscarEncuentrosAdmin({ ...filtros, cursor: pageParam ?? undefined }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (ultimaPagina) => ultimaPagina.nextCursor ?? undefined,
  });
}
