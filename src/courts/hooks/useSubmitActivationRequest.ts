import { useMutation, useQueryClient } from '@tanstack/react-query';

import { enviarSolicitudActivacion } from '../api/courtsApi';

export function useSubmitActivationRequest(canchaId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => enviarSolicitudActivacion(canchaId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['courts', canchaId, 'activation-request'] });
    },
  });
}
