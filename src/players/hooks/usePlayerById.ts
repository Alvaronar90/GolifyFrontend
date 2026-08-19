import { useQuery } from '@tanstack/react-query';

import { ApiError } from '../../shared/api/httpClient';
import { obtenerPerfil } from '../api/playersApi';
import type { PlayerProfile } from '../api/types';

export interface PlayerByIdResult {
  encontrado: boolean;
  perfil: PlayerProfile | null;
}

/** Convierte el 404 de "usuario inexistente" en un resultado normal (no en un error de query) —
 * así el componente distingue "no encontrado" de un error de red real sin inspeccionar el status. */
async function consultarPerfilOAusente(usuarioId: string): Promise<PlayerByIdResult> {
  try {
    const perfil = await obtenerPerfil(usuarioId);
    return { encontrado: true, perfil };
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return { encontrado: false, perfil: null };
    }
    throw error;
  }
}

export function usePlayerById(usuarioId: string) {
  return useQuery({
    queryKey: ['players', usuarioId],
    queryFn: () => consultarPerfilOAusente(usuarioId),
    enabled: !!usuarioId,
  });
}
