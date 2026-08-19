import { useQuery } from '@tanstack/react-query';

import { useSessionStore } from '../../shared/session/sessionStore';
import { obtenerMisEncuentros } from '../api/matchesApi';

/** GET /matches/mine no pagina (D2 de design.md) — a diferencia de useMyBookings. */
export function useMyMatches() {
  const sesion = useSessionStore((state) => state.sesion);

  return useQuery({
    queryKey: ['matches', 'mine'],
    queryFn: obtenerMisEncuentros,
    enabled: !!sesion,
  });
}
