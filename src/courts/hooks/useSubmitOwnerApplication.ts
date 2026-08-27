import { useMutation, useQueryClient } from '@tanstack/react-query';

import { enviarSolicitudDueno } from '../api/courtsApi';

export function useSubmitOwnerApplication() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: enviarSolicitudDueno,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['courts', 'owner-application', 'me'] });
    },
  });
}
