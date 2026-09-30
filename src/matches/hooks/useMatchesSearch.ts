import { useInfiniteQuery } from '@tanstack/react-query';

import { buscarEncuentros } from '../api/matchesApi';
import type { Genero, Nivel, RangoEdad } from '../api/types';

export interface FiltrosBusquedaEncuentros {
  fecha?: string;
  nivel?: Nivel;
  genero?: Genero;
  /** Categoría de edad; `LIBRE` incluye también los encuentros sin rango. */
  rangoEdad?: RangoEdad;
  departamentoId?: number;
  municipioId?: number;
}

/** Mismo patrón de cursor que useCourtsSearch/useMyBookings. `enabled` permite esperar a que se
 * resuelva la ubicación del perfil antes de la primera consulta. */
export function useMatchesSearch(filtros: FiltrosBusquedaEncuentros, { enabled = true }: { enabled?: boolean } = {}) {
  return useInfiniteQuery({
    queryKey: ['matches', 'search', filtros],
    queryFn: ({ pageParam }) => buscarEncuentros({ ...filtros, cursor: pageParam ?? undefined }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (ultimaPagina) => ultimaPagina.nextCursor ?? undefined,
    enabled,
  });
}
