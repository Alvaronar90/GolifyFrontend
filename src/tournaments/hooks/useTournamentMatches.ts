import { useQuery } from '@tanstack/react-query';

import { obtenerPartidos } from '../api/tournamentsApi';

export function useTournamentMatches(id: string) {
  return useQuery({
    queryKey: ['tournaments', id, 'matches'],
    queryFn: () => obtenerPartidos(id),
    enabled: !!id,
  });
}
