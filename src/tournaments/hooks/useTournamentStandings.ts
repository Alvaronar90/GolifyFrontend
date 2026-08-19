import { useQuery } from '@tanstack/react-query';

import { obtenerTabla } from '../api/tournamentsApi';

export function useTournamentStandings(id: string) {
  return useQuery({
    queryKey: ['tournaments', id, 'standings'],
    queryFn: () => obtenerTabla(id),
    enabled: !!id,
  });
}
