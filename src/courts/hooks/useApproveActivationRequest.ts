import { useMutation, useQueryClient } from '@tanstack/react-query';

import { aprobarSolicitudActivacion } from '../api/courtsApi';

export function useApproveActivationRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => aprobarSolicitudActivacion(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['courts', 'activation-requests'] });
    },
  });
}
