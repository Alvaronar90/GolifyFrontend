import { useInfiniteQuery } from '@tanstack/react-query';

import { buscarTorneosAdmin } from '../api/adminApi';
import type { EstadoTorneo } from '../../tournaments/api/types';

export interface FiltrosBusquedaTorneosAdmin {
  nombre?: string;
  organizador?: string;
  estado?: EstadoTorneo;
}

/** Mismo patrón de cursor que useTeamsSearch/useTournamentsSearch. */
export function useAdminTournamentsSearch(filtros: FiltrosBusquedaTorneosAdmin) {
  return useInfiniteQuery({
    queryKey: ['admin', 'tournaments', 'search', filtros],
    queryFn: ({ pageParam }) => buscarTorneosAdmin({ ...filtros, cursor: pageParam ?? undefined }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (ultimaPagina) => ultimaPagina.nextCursor ?? undefined,
  });
}
