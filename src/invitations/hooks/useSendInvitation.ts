import { useMutation, useQueryClient } from '@tanstack/react-query';

import { enviarInvitacion } from '../api/invitationsApi';
import type { SendInvitationRequest } from '../api/types';

export function useSendInvitation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (datos: SendInvitationRequest) => enviarInvitacion(datos),
    onSuccess: (invitacion) => {
      queryClient.invalidateQueries({ queryKey: ['invitations', 'sent', invitacion.tipoObjetivo, invitacion.objetivoId] });
    },
  });
}
