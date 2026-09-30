/** DTOs del contrato de backend citado en proposal.md (notifications). */

export type TipoNotificacion =
  | 'INVITACION_RECIBIDA'
  | 'INVITACION_ACEPTADA'
  | 'INVITACION_RECHAZADA'
  | 'ENCUENTRO_CANCELADO'
  | 'ENCUENTRO_DISPONIBLE'
  | 'EQUIPO_DISUELTO'
  | 'TORNEO_CANCELADO'
  | 'SUSCRIPCION_ACTIVADA'
  | 'SUSCRIPCION_VENCIDA'
  | 'RESERVA_CANCELADA'
  | 'RESERVA_DESPLAZADA'
  | 'COMPROBANTE_CONFIRMADO'
  | 'COMPROBANTE_RECHAZADO';

export interface Notification {
  id: string;
  usuarioId: string;
  tipo: TipoNotificacion;
  mensaje: string;
  referenciaId: string | null;
  leida: boolean;
  creadoEn: string;
}

export interface NotificationsPage {
  items: Notification[];
  siguienteCursor: string | null;
}

export type Plataforma = 'IOS' | 'ANDROID';

export interface RegisterDeviceRequest {
  token: string;
  plataforma: Plataforma;
}
