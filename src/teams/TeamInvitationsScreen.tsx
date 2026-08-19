import { RouteProp, useRoute } from '@react-navigation/native';

import { SentInvitationsPanel } from '../invitations/SentInvitationsPanel';
import { ApiError } from '../shared/api/httpClient';
import type { TeamsStackParamList } from './TeamsStack';

/** Wrapper fino sobre SentInvitationsPanel para EQUIPO (D1 de design.md de add-tournaments-core)
 * — mismos testIDs/mensajes que antes del refactor, sin cambio de comportamiento observable. */
export function TeamInvitationsScreen() {
  const { params } = useRoute<RouteProp<TeamsStackParamList, 'TeamInvitations'>>();
  const teamId = params.teamId;

  return (
    <SentInvitationsPanel
      tipoObjetivo="EQUIPO"
      objetivoId={teamId}
      tituloForm="Invitar miembro"
      textoVacio="Todavía no invitaste a nadie."
      mensajeError={mensajeError}
      testIds={{
        cargando: 'equipo-invitaciones-cargando',
        vacio: 'equipo-invitaciones-vacio',
        item: (id) => `equipo-invitacion-${id}`,
        cancelar: (id) => `equipo-invitacion-cancelar-${id}`,
        receptorId: 'equipo-invitaciones-receptor-id',
        enviar: 'equipo-invitaciones-enviar',
      }}
    />
  );
}

function mensajeError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.codigo === 'RECEPTOR_YA_PARTICIPA') {
      return 'Ese jugador ya es miembro del equipo.';
    }
    if (error.codigo === 'INVITACION_PENDIENTE_DUPLICADA') {
      return 'Ya le enviaste una invitación pendiente a ese jugador.';
    }
    if (error.status === 409) {
      return 'El equipo ya no está activo.';
    }
  }
  return 'No se pudo enviar la invitación. Revisá tu conexión e intentá de nuevo.';
}
