import { useQuery } from '@tanstack/react-query';

import { ApiError } from '../../shared/api/httpClient';
import { obtenerEquipo } from '../api/teamsApi';
import type { TeamDetail } from '../api/types';

export interface TeamResult {
  disponible: boolean;
  equipo: TeamDetail | null;
}

/** Convierte el 404 de "equipo inexistente" en un resultado normal — mismo criterio que
 * useCourt/useBooking/useMatch. */
async function consultarEquipoOAusente(id: string): Promise<TeamResult> {
  try {
    const equipo = await obtenerEquipo(id);
    return { disponible: true, equipo };
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return { disponible: false, equipo: null };
    }
    throw error;
  }
}

export function useTeam(id: string) {
  return useQuery({
    queryKey: ['teams', id],
    queryFn: () => consultarEquipoOAusente(id),
    enabled: !!id,
  });
}
