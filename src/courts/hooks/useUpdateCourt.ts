import { useMutation, useQueryClient } from '@tanstack/react-query';

import { editarCancha } from '../api/courtsApi';
import type { CourtFormRequest } from '../api/types';

export function useUpdateCourt(id: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (datos: CourtFormRequest) => editarCancha(id, datos),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['courts', 'mine'] });
      queryClient.invalidateQueries({ queryKey: ['courts', id] });
    },
  });
}
