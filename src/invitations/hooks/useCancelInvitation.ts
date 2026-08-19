import { useMutation, useQueryClient } from '@tanstack/react-query';

import { cancelarInvitacion } from '../api/invitationsApi';
import type { TipoObjetivoInvitacion } from '../api/types';

export function useCancelInvitation(tipoObjetivo: TipoObjetivoInvitacion, objetivoId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => cancelarInvitacion(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invitations', 'sent', tipoObjetivo, objetivoId] });
    },
  });
}
