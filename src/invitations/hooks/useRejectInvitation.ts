import { useMutation, useQueryClient } from '@tanstack/react-query';

import { rechazarInvitacion } from '../api/invitationsApi';

export function useRejectInvitation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => rechazarInvitacion(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invitations', 'inbox'] });
    },
  });
}
