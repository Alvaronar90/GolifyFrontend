import { useQuery } from '@tanstack/react-query';

import { obtenerDepartamentos } from '../api/locationsApi';

/** Catálogo acotado (~33 filas), sin paginación — se consulta una vez y queda en cache de TanStack Query. */
export function useDepartamentos() {
  return useQuery({
    queryKey: ['locations', 'departamentos'],
    queryFn: obtenerDepartamentos,
  });
}
