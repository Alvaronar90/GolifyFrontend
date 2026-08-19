import { useMutation, useQueryClient } from '@tanstack/react-query';

import { registrarCancha } from '../api/courtsApi';
import type { CourtFormRequest } from '../api/types';

export function useRegisterCourt() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (datos: CourtFormRequest) => registrarCancha(datos),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['courts', 'mine'] });
    },
  });
}
