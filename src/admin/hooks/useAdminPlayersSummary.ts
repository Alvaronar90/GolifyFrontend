import { useQuery } from '@tanstack/react-query';

import { obtenerResumenJugadores } from '../api/adminApi';

export function useAdminPlayersSummary(enabled = true) {
  return useQuery({
    queryKey: ['admin', 'summary', 'players'],
    queryFn: obtenerResumenJugadores,
    enabled,
  });
}
