import { useQuery } from '@tanstack/react-query';

import { useSessionStore } from '../../shared/session/sessionStore';
import { obtenerMisEquipos } from '../api/teamsApi';

/** GET /teams/mine no pagina — mismo patrón que useMyCourts/useMyMatches. */
export function useMyTeams() {
  const sesion = useSessionStore((state) => state.sesion);

  return useQuery({
    queryKey: ['teams', 'mine'],
    queryFn: obtenerMisEquipos,
    enabled: !!sesion,
  });
}
