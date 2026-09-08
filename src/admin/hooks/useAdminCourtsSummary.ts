import { useQuery } from '@tanstack/react-query';

import { obtenerResumenCanchas } from '../api/adminApi';

export function useAdminCourtsSummary(enabled = true) {
  return useQuery({
    queryKey: ['admin', 'summary', 'courts'],
    queryFn: obtenerResumenCanchas,
    enabled,
  });
}
