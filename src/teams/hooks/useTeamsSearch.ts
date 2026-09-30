import { useInfiniteQuery } from '@tanstack/react-query';

import { buscarEquipos } from '../api/teamsApi';
import type { CategoriaEquipo } from '../api/types';

export interface FiltrosBusquedaEquipos {
  ciudad?: string;
  departamento?: string;
  categoria?: CategoriaEquipo;
  nombre?: string;
}

/** Mismo patrón de cursor que useCourtsSearch/useMyBookings/useMatchesSearch. */
export function useTeamsSearch(filtros: FiltrosBusquedaEquipos, { enabled = true }: { enabled?: boolean } = {}) {
  return useInfiniteQuery({
    queryKey: ['teams', 'search', filtros],
    queryFn: ({ pageParam }) => buscarEquipos({ ...filtros, cursor: pageParam ?? undefined }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (ultimaPagina) => ultimaPagina.siguienteCursor ?? undefined,
    enabled,
  });
}
