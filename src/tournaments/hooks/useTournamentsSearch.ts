import { useInfiniteQuery } from '@tanstack/react-query';

import { buscarTorneos } from '../api/tournamentsApi';
import type { CategoriaTorneo } from '../api/types';

export interface FiltrosBusquedaTorneos {
  ciudad?: string;
  nombre?: string;
  categoria?: CategoriaTorneo;
}

/** Mismo patrón de cursor que useTeamsSearch/useCourtsSearch. */
export function useTournamentsSearch(filtros: FiltrosBusquedaTorneos, { enabled = true }: { enabled?: boolean } = {}) {
  return useInfiniteQuery({
    queryKey: ['tournaments', 'search', filtros],
    queryFn: ({ pageParam }) => buscarTorneos({ ...filtros, cursor: pageParam ?? undefined }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (ultimaPagina) => ultimaPagina.siguienteCursor ?? undefined,
    enabled,
  });
}
