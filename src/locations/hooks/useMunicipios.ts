import { useQuery } from '@tanstack/react-query';

import { obtenerMunicipios } from '../api/locationsApi';

/** Solo se dispara cuando hay un departamento seleccionado (spec locations: "Municipio deshabilitado sin departamento"). */
export function useMunicipios(departamentoId: number | null) {
  return useQuery({
    queryKey: ['locations', 'municipios', departamentoId],
    queryFn: () => obtenerMunicipios(departamentoId as number),
    enabled: departamentoId != null,
  });
}
