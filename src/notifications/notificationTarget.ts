import type { TipoNotificacion } from './api/types';

export interface NotificationTarget {
  tab: 'Canchas' | 'Encuentros' | 'Equipos' | 'Torneos' | 'Perfil';
  screen: string;
  params?: Record<string, string>;
}

/** Tabla estática D1 de design.md — un `referenciaId` significa cosas distintas según `tipo`, así
 * que se resuelve con un switch explícito, no un router genérico. Función pura (no hook) a
 * propósito: se llama desde un handler de `onPress`, no desde el cuerpo de un componente. */
export function resolveNotificationTarget(tipo: TipoNotificacion, referenciaId: string | null): NotificationTarget | null {
  switch (tipo) {
    case 'INVITACION_RECIBIDA':
    case 'INVITACION_ACEPTADA':
    case 'INVITACION_RECHAZADA':
      return { tab: 'Perfil', screen: 'InvitationsInbox' };
    case 'ENCUENTRO_CANCELADO':
    case 'ENCUENTRO_DISPONIBLE':
      return referenciaId ? { tab: 'Encuentros', screen: 'MatchDetail', params: { encuentroId: referenciaId } } : null;
    case 'TORNEO_CANCELADO':
      return referenciaId ? { tab: 'Torneos', screen: 'TournamentDetail', params: { tournamentId: referenciaId } } : null;
    case 'RESERVA_CANCELADA':
    case 'RESERVA_DESPLAZADA':
    case 'COMPROBANTE_CONFIRMADO':
    case 'COMPROBANTE_RECHAZADO':
      return referenciaId ? { tab: 'Canchas', screen: 'BookingDetail', params: { reservaId: referenciaId } } : null;
    case 'EQUIPO_DISUELTO':
    case 'SUSCRIPCION_ACTIVADA':
    case 'SUSCRIPCION_VENCIDA':
      return null;
    default:
      return null;
  }
}
