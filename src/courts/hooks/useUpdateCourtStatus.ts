import { useMutation, useQueryClient } from '@tanstack/react-query';

import { cambiarEstadoCancha } from '../api/courtsApi';
import type { EstadoCancha } from '../api/types';

export function useUpdateCourtStatus(id: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (estado: EstadoCancha) => cambiarEstadoCancha(id, estado),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['courts', 'mine'] });
    },
  });
}
