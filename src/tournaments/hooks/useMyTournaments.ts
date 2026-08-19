import { useQuery } from '@tanstack/react-query';

import { useSessionStore } from '../../shared/session/sessionStore';
import { obtenerMisTorneos } from '../api/tournamentsApi';

/** GET /tournaments/mine no pagina — mismo patrón que useMyCourts/useMyMatches/useMyTeams. */
export function useMyTournaments() {
  const sesion = useSessionStore((state) => state.sesion);

  return useQuery({
    queryKey: ['tournaments', 'mine'],
    queryFn: obtenerMisTorneos,
    enabled: !!sesion,
  });
}
