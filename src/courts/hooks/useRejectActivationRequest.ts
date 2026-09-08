import { useMutation, useQueryClient } from '@tanstack/react-query';

import { rechazarSolicitudActivacion } from '../api/courtsApi';

export function useRejectActivationRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => rechazarSolicitudActivacion(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['courts', 'activation-requests'] });
    },
  });
}
