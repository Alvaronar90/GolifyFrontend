import { useQuery } from '@tanstack/react-query';

import { obtenerRecibidas } from '../api/invitationsApi';
import type { TipoObjetivoInvitacion } from '../api/types';

/** Invitación PENDIENTE del usuario para un objetivo (o `null`) — el detalle del encuentro la usa
 * para ofrecer aceptar/rechazar ahí mismo. */
export function useReceivedInvitation(tipoObjetivo: TipoObjetivoInvitacion, objetivoId: string, enabled: boolean) {
  return useQuery({
    queryKey: ['invitations', 'received', tipoObjetivo, objetivoId],
    queryFn: async () => {
      const { items } = await obtenerRecibidas(tipoObjetivo, objetivoId);
      return items.find((invitacion) => invitacion.estado === 'PENDIENTE') ?? null;
    },
    enabled: enabled && !!objetivoId,
  });
}
