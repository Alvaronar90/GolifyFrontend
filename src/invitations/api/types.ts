/** DTOs del contrato de backend citado en proposal.md (invitations). ENCUENTRO desde
 * add-invitations-core, EQUIPO agregado por add-teams-core, TORNEO por add-tournaments-core. */

export type EstadoInvitacion = 'PENDIENTE' | 'ACEPTADA' | 'RECHAZADA' | 'CANCELADA';
export type TipoObjetivoInvitacion = 'ENCUENTRO' | 'EQUIPO' | 'TORNEO';

export interface Invitation {
  id: string;
  tipoObjetivo: TipoObjetivoInvitacion;
  objetivoId: string;
  emisorId: string;
  emisorNombre: string | null;
  emisorFotoUrl: string | null;
  receptorId: string;
  receptorNombre: string | null;
  receptorFotoUrl: string | null;
  estado: EstadoInvitacion;
  creadoEn: string;
  actualizadoEn: string;
}

/** Exactamente uno de `receptorId`/`equipoId` — el envío por equipo (`equipoId`) solo lo usa
 * `matches` desde `encuentros-configuracion-avanzada`. */
export interface SendInvitationRequest {
  tipoObjetivo: TipoObjetivoInvitacion;
  objetivoId: string;
  receptorId?: string;
  equipoId?: string;
}

export type MotivoOmision = 'YA_PARTICIPA' | 'INVITACION_PENDIENTE_EXISTENTE' | 'USUARIO_INACTIVO';

export interface MiembroOmitido {
  usuarioId: string;
  motivo: MotivoOmision;
}

export interface TeamInvitationBatchResponse {
  invitacionesCreadas: Invitation[];
  miembrosOmitidos: MiembroOmitido[];
}

/** Solo obligatorio al aceptar una invitación tipoObjetivo: "TORNEO" (D2 de design.md). */
export interface AcceptInvitationRequest {
  equipoId?: string;
}

export interface InvitationsPage {
  items: Invitation[];
  siguienteCursor: string | null;
}
