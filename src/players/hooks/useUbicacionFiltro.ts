import { useState } from 'react';

import type { UbicacionValue } from '../../locations/components/UbicacionSelect';
import { useDepartamentos } from '../../locations/hooks/useDepartamentos';
import { useMunicipios } from '../../locations/hooks/useMunicipios';
import { usePlayerMe } from './usePlayerMe';

export interface UbicacionFiltro {
  ubicacion: UbicacionValue;
  setUbicacion: (value: UbicacionValue) => void;
  /** Nombres del catálogo (`descripcion`) de la ubicación vigente — lo que esperan los filtros de
   * texto de `GET /teams`/`GET /tournaments` (`ciudad`/`departamento`, coincidencia exacta). */
  departamentoNombre?: string;
  municipioNombre?: string;
  /** `false` mientras se resuelve el perfil: el buscador no debe consultar todavía, para no mostrar
   * un primer resultado sin filtrar que enseguida se reemplaza por el filtrado. */
  listo: boolean;
}

/**
 * Filtro de ubicación de los buscadores, preseleccionado con el departamento/municipio del perfil
 * del usuario (`GET /players/me`). Mientras el usuario no toque el selector, la ubicación vigente
 * es la del perfil; al elegir otra (incluida "Todos") pasa a mandar la elección — sin `useEffect`
 * que copie el perfil a un estado local.
 */
export function useUbicacionFiltro(): UbicacionFiltro {
  const perfil = usePlayerMe();
  const [elegida, setElegida] = useState<UbicacionValue | null>(null);

  const ubicacion: UbicacionValue = elegida ?? {
    departamentoId: perfil.data?.departamentoId ?? null,
    municipioId: perfil.data?.municipioId ?? null,
  };

  const departamentos = useDepartamentos();
  const municipios = useMunicipios(ubicacion.departamentoId);

  const departamentoNombre = elegida
    ? departamentos.data?.find((d) => d.id === ubicacion.departamentoId)?.descripcion
    : (perfil.data?.departamentoNombre ?? undefined);
  const municipioNombre = elegida
    ? municipios.data?.find((m) => m.id === ubicacion.municipioId)?.descripcion
    : (perfil.data?.municipioNombre ?? undefined);

  return {
    ubicacion,
    setUbicacion: setElegida,
    departamentoNombre,
    municipioNombre,
    listo: !perfil.isLoading,
  };
}
