import { useInfiniteQuery } from '@tanstack/react-query';

import { listarCanchasPorEstado } from '../api/courtsApi';
import type { EstadoCancha } from '../api/types';

/** Listado administrativo por estado, con nombre como filtro opcional dentro de la sección — mismo
 * patrón de cursor que useCourtsSearch. */
export function useCourtsByStatus(estado: EstadoCancha, nombre: string) {
  return useInfiniteQuery({
    queryKey: ['courts', 'admin', estado, nombre],
    queryFn: ({ pageParam }) =>
      listarCanchasPorEstado({ estado, nombre: nombre.trim() || undefined, cursor: pageParam ?? undefined }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (ultimaPagina) => ultimaPagina.nextCursor ?? undefined,
  });
}
