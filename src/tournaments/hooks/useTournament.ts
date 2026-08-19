import { useQuery } from '@tanstack/react-query';

import { ApiError } from '../../shared/api/httpClient';
import { obtenerTorneo } from '../api/tournamentsApi';
import type { TournamentDetail } from '../api/types';

export interface TournamentResult {
  disponible: boolean;
  torneo: TournamentDetail | null;
}

/** Convierte el 404 de "torneo inexistente" en un resultado normal — mismo criterio que
 * useTeam/useCourt/useBooking/useMatch. */
async function consultarTorneoOAusente(id: string): Promise<TournamentResult> {
  try {
    const torneo = await obtenerTorneo(id);
    return { disponible: true, torneo };
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return { disponible: false, torneo: null };
    }
    throw error;
  }
}

export function useTournament(id: string) {
  return useQuery({
    queryKey: ['tournaments', id],
    queryFn: () => consultarTorneoOAusente(id),
    enabled: !!id,
  });
}
