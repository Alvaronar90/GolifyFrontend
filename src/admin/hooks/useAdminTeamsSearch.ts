import { useInfiniteQuery } from '@tanstack/react-query';

import { buscarEquiposAdmin } from '../api/adminApi';
import type { EstadoCuenta } from '../api/types';

export interface FiltrosBusquedaEquiposAdmin {
  nombre?: string;
  integrantesMin?: number;
  integrantesMax?: number;
  capitanEstado?: EstadoCuenta;
}

/** Mismo patrón de cursor que useTeamsSearch/useTournamentsSearch. */
export function useAdminTeamsSearch(filtros: FiltrosBusquedaEquiposAdmin) {
  return useInfiniteQuery({
    queryKey: ['admin', 'teams', 'search', filtros],
    queryFn: ({ pageParam }) => buscarEquiposAdmin({ ...filtros, cursor: pageParam ?? undefined }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (ultimaPagina) => ultimaPagina.nextCursor ?? undefined,
  });
}
