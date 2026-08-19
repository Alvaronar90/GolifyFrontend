import { useQuery } from '@tanstack/react-query';

import { ApiError } from '../../shared/api/httpClient';
import { obtenerEncuentro } from '../api/matchesApi';
import type { MatchDetail } from '../api/types';

export interface MatchResult {
  disponible: boolean;
  encuentro: MatchDetail | null;
  /** Calculado en el momento del fetch, no del render (mismo motivo que useBooking: Date.now() es
   * impuro y React lo prohíbe durante el render, incluso dentro de useMemo). */
  esFuturo: boolean;
}

/** Convierte el 404 de "encuentro inexistente" en un resultado normal — mismo criterio que
 * useCourt/useBooking. */
async function consultarEncuentroOAusente(id: string): Promise<MatchResult> {
  try {
    const encuentro = await obtenerEncuentro(id);
    return { disponible: true, encuentro, esFuturo: new Date(encuentro.inicio).getTime() > Date.now() };
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return { disponible: false, encuentro: null, esFuturo: false };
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
