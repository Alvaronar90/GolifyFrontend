import { RouteProp, useRoute } from '@react-navigation/native';

import type { MatchesStackParamList } from '../matches/MatchesStack';
import { ApiError } from '../shared/api/httpClient';
import { SentInvitationsPanel } from './SentInvitationsPanel';

/** Wrapper fino sobre SentInvitationsPanel para ENCUENTRO (D1 de design.md de
 * add-tournaments-core) — mismos testIDs/mensajes que antes del refactor, sin cambio de
 * comportamiento observable. */
export function SentInvitationsScreen() {
  const { params } = useRoute<RouteProp<MatchesStackParamList, 'SentInvitations'>>();
  const encuentroId = params.encuentroId;

  return (
    <SentInvitationsPanel
      tipoObjetivo="ENCUENTRO"
      objetivoId={encuentroId}
      tituloForm="Convocar jugador"
      textoVacio="Todavía no convocaste a nadie."
      mensajeError={mensajeError}
      permiteEquipo
      testIds={{
        cargando: 'invitaciones-enviadas-cargando',
        vacio: 'invitaciones-enviadas-vacio',
        item: (id) => `invitacion-enviada-${id}`,
        cancelar: (id) => `invitacion-cancelar-${id}`,
        receptorId: 'invitaciones-receptor-id',
        enviar: 'invitaciones-enviar',
      }}
    />
  );
}

function mensajeError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.codigo === 'RECEPTOR_YA_PARTICIPA') {
      return 'Ese jugador ya participa en el encuentro.';
    }
    if (error.codigo === 'INVITACION_PENDIENTE_DUPLICADA') {
      return 'Ya le enviaste una invitación pendiente a ese jugador.';
    }
    if (error.status === 422) {
      return 'No podés invitarte a vos mismo.';
    }
    if (error.status === 409) {
      return 'El encuentro ya no está vigente para enviar invitaciones.';
    }
  }
  return 'No se pudo enviar la invitación. Revisá tu conexión e intentá de nuevo.';
}
