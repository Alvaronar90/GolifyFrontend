import { useQuery } from '@tanstack/react-query';

import { buscarCanchasPorNombre } from '../api/courtsApi';

/** Búsqueda administrativa por nombre (GET /courts?nombre=, rol ADMIN) — sin paginación por cursor
 * en la UI todavía, mismo criterio de simplicidad ya usado en useOwnerApplicationsAdmin. */
export function useCourtsAdminSearch(nombre: string) {
  return useQuery({
    queryKey: ['courts', 'admin-search', nombre],
    queryFn: () => buscarCanchasPorNombre({ nombre }),
    enabled: nombre.trim().length > 0,
  });
}
