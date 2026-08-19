import { useQuery } from '@tanstack/react-query';

import { ApiError } from '../../shared/api/httpClient';
import { obtenerEncuentro } from '../api/matchesApi';
import type { MatchDetail } from '../api/types';

export interface MatchResult {
  disponible: boolean;
  encuentro: MatchDetail | null;
}

/** Convierte el 404 de "encuentro inexistente" en un resultado normal — mismo criterio que
 * useCourt/useBooking. */
async function consultarEncuentroOAusente(id: string): Promise<MatchResult> {
  try {
    const encuentro = await obtenerEncuentro(id);
    return { disponible: true, encuentro };
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return { disponible: false, encuentro: null };
    }
    throw error;
  }
}

export function useMatch(id: string) {
  return useQuery({
    queryKey: ['matches', id],
    queryFn: () => consultarEncuentroOAusente(id),
    enabled: !!id,
  });
}
