import { useMutation, useQueryClient } from '@tanstack/react-query';

import { rechazarSolicitudDueno } from '../api/courtsApi';

export function useRejectOwnerApplication() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (usuarioId: string) => rechazarSolicitudDueno(usuarioId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['courts', 'owner-applications'] });
    },
  });
}
