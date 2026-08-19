import { useInfiniteQuery } from '@tanstack/react-query';

import { buscarCanchas } from '../api/courtsApi';

/** Paginación por cursor (D3 de design.md) — el componente decide cuándo pedir la próxima página
 * con un botón "cargar más", no con un listener de scroll. */
export function useCourtsSearch(ciudad: string) {
  return useInfiniteQuery({
    queryKey: ['courts', 'search', ciudad],
    queryFn: ({ pageParam }) => buscarCanchas({ ciudad, cursor: pageParam ?? undefined }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (ultimaPagina) => ultimaPagina.nextCursor ?? undefined,
    enabled: !!ciudad,
  });
}
