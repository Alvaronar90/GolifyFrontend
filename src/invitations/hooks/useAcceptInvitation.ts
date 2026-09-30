import { useMutation, useQueryClient } from '@tanstack/react-query';

import { aceptarInvitacion } from '../api/invitationsApi';

interface AceptarArgs {
  id: string;
  equipoId?: string;
}

/** Aceptar une al receptor a su objetivo (participante de encuentro, miembro de equipo, o equipo
 * inscrito en torneo), así que también invalida la cache del módulo correspondiente. `equipoId`
 * solo se envía para invitaciones TORNEO (D2 de design.md de add-tournaments-core). */
export function useAcceptInvitation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, equipoId }: AceptarArgs) => aceptarInvitacion(id, equipoId ? { equipoId } : undefined),
    onSuccess: (invitacion) => {
      queryClient.invalidateQueries({ queryKey: ['invitations', 'inbox'] });
      queryClient.invalidateQueries({ queryKey: ['invitations', 'received'] });
      switch (invitacion.tipoObjetivo) {
        case 'ENCUENTRO':
          queryClient.invalidateQueries({ queryKey: ['matches', invitacion.objetivoId] });
          queryClient.invalidateQueries({ queryKey: ['matches', 'mine'] });
          break;
        case 'EQUIPO':
          queryClient.invalidateQueries({ queryKey: ['teams', invitacion.objetivoId] });
          break;
        case 'TORNEO':
          queryClient.invalidateQueries({ queryKey: ['tournaments', invitacion.objetivoId] });
          break;
      }
    },
  });
}
