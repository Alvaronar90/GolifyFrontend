import { useMutation, useQueryClient } from '@tanstack/react-query';

import { aprobarSolicitudDueno } from '../api/courtsApi';

export function useApproveOwnerApplication() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (usuarioId: string) => aprobarSolicitudDueno(usuarioId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['courts', 'owner-applications'] });
    },
  });
}
