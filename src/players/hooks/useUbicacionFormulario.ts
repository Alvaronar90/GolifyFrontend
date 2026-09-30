import { useState } from 'react';

import type { UbicacionValue } from '../../locations/components/UbicacionSelect';
import { useDepartamentos } from '../../locations/hooks/useDepartamentos';
import { useMunicipios } from '../../locations/hooks/useMunicipios';
import { usePlayerMe } from './usePlayerMe';

export interface UbicacionTexto {
  departamento: string;
  ciudad: string;
}

export interface UbicacionFormulario {
  ubicacion: UbicacionValue;
  setUbicacion: (value: UbicacionValue) => void;
  /** Nombres del catálogo de la ubicación elegida, o `null` si falta departamento o municipio —
   * `teams`/`tournaments` siguen recibiendo `ciudad`/`departamento` como texto. */
  texto: UbicacionTexto | null;
}

/**
 * Ubicación de los formularios de equipo/torneo con `UbicacionSelect`. Al editar, el valor inicial
 * se deduce buscando en el catálogo los nombres guardados en la entidad (`departamento`/`ciudad`);
 * al crear, se preselecciona la ubicación del perfil. En ambos casos es un valor derivado (sin
 * `useEffect`) hasta que el usuario elige otra ubicación.
 */
export function useUbicacionFormulario(
  existente: UbicacionTexto | null | undefined,
  esEdicion: boolean,
): UbicacionFormulario {
  const perfil = usePlayerMe();
  const departamentos = useDepartamentos();
  const [elegida, setElegida] = useState<UbicacionValue | null>(null);

  const departamentoExistenteId = esEdicion
    ? (departamentos.data?.find((d) => d.descripcion === existente?.departamento)?.id ?? null)
    : null;
  const municipiosExistentes = useMunicipios(departamentoExistenteId);

  const inicial: UbicacionValue = esEdicion
    ? {
        departamentoId: departamentoExistenteId,
        municipioId: municipiosExistentes.data?.find((m) => m.descripcion === existente?.ciudad)?.id ?? null,
      }
    : { departamentoId: perfil.data?.departamentoId ?? null, municipioId: perfil.data?.municipioId ?? null };

  const ubicacion = elegida ?? inicial;
  const municipios = useMunicipios(ubicacion.departamentoId);

  const departamento = departamentos.data?.find((d) => d.id === ubicacion.departamentoId)?.descripcion;
  const ciudad = municipios.data?.find((m) => m.id === ubicacion.municipioId)?.descripcion;

  return {
    ubicacion,
    setUbicacion: setElegida,
    texto: departamento && ciudad ? { departamento, ciudad } : null,
  };
}
