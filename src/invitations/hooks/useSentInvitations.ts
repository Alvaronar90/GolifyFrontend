import { useQuery } from '@tanstack/react-query';

import { obtenerEnviadas } from '../api/invitationsApi';
import type { TipoObjetivoInvitacion } from '../api/types';

export function useSentInvitations(tipoObjetivo: TipoObjetivoInvitacion, objetivoId: string) {
  return useQuery({
    queryKey: ['invitations', 'sent', tipoObjetivo, objetivoId],
    queryFn: () => obtenerEnviadas(tipoObjetivo, objetivoId),
    enabled: !!objetivoId,
  });
}
