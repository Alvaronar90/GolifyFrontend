import { useInfiniteQuery } from '@tanstack/react-query';

import { listarCanchasPorEstado } from '../api/courtsApi';
import type { UbicacionValue } from '../../locations/components/UbicacionSelect';
import type { EstadoCancha } from '../api/types';

/** Listado administrativo por estado, con nombre (filtro propio de la sección) y ubicación (filtro
 * principal compartido por ambas secciones) opcionales — mismo patrón de cursor que useCourtsSearch. */
export function useCourtsByStatus(
  estado: EstadoCancha,
  nombre: string,
  ubicacion: UbicacionValue,
  { enabled = true }: { enabled?: boolean } = {},
) {
  return useInfiniteQuery({
    queryKey: ['courts', 'admin', estado, nombre, ubicacion.departamentoId, ubicacion.municipioId],
    queryFn: ({ pageParam }) =>
      listarCanchasPorEstado({
        estado,
        nombre: nombre.trim() || undefined,
        departamentoId: ubicacion.departamentoId ?? undefined,
        municipioId: ubicacion.municipioId ?? undefined,
        cursor: pageParam ?? undefined,
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (ultimaPagina) => ultimaPagina.nextCursor ?? undefined,
    enabled,
  });
}
