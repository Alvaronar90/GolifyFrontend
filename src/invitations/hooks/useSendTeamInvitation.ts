import { useMutation, useQueryClient } from '@tanstack/react-query';

import { enviarInvitacionAEquipo } from '../api/invitationsApi';

/** Envío a un equipo completo — invalida la misma query key que useSendInvitation, ya que las
 * invitaciones creadas por el lote son filas `ENCUENTRO` normales en la misma lista de enviadas. */
export function useSendTeamInvitation(objetivoId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (equipoId: string) => enviarInvitacionAEquipo({ objetivoId, equipoId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invitations', 'sent', 'ENCUENTRO', objetivoId] });
    },
  });
}
