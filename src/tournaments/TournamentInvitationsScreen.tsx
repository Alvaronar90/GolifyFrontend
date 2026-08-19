import { RouteProp, useRoute } from '@react-navigation/native';

import { SentInvitationsPanel } from '../invitations/SentInvitationsPanel';
import { ApiError } from '../shared/api/httpClient';
import type { TournamentsStackParamList } from './TournamentsStack';

/** Wrapper fino sobre SentInvitationsPanel para TORNEO (D1 de design.md) — el envío no pide el
 * equipo del receptor, eso lo elige recién al aceptar (ver InvitationsInboxScreen). */
export function TournamentInvitationsScreen() {
  const { params } = useRoute<RouteProp<TournamentsStackParamList, 'TournamentInvitations'>>();
  const tournamentId = params.tournamentId;

  return (
    <SentInvitationsPanel
      tipoObjetivo="TORNEO"
      objetivoId={tournamentId}
      tituloForm="Convocar equipo"
      textoVacio="Todavía no convocaste a nadie."
      mensajeError={mensajeError}
      testIds={{
        cargando: 'torneo-invitaciones-cargando',
        vacio: 'torneo-invitaciones-vacio',
        item: (id) => `torneo-invitacion-${id}`,
        cancelar: (id) => `torneo-invitacion-cancelar-${id}`,
        receptorId: 'torneo-invitaciones-receptor-id',
        enviar: 'torneo-invitaciones-enviar',
      }}
    />
  );
}

function mensajeError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.codigo === 'INVITACION_PENDIENTE_DUPLICADA') {
      return 'Ya le enviaste una invitación pendiente a ese jugador.';
    }
    if (error.status === 409) {
      return 'El torneo ya no admite convocatorias.';
    }
  }
  return 'No se pudo enviar la invitación. Revisá tu conexión e intentá de nuevo.';
}
