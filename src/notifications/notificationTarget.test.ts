import { resolveNotificationTarget } from './notificationTarget';

describe('resolveNotificationTarget', () => {
  it.each(['INVITACION_RECIBIDA', 'INVITACION_ACEPTADA', 'INVITACION_RECHAZADA'] as const)('%s navega a la bandeja de invitaciones', (tipo) => {
    expect(resolveNotificationTarget(tipo, null)).toEqual({ tab: 'Perfil', screen: 'InvitationsInbox' });
  });

  it('ENCUENTRO_CANCELADO navega al detalle del encuentro', () => {
    expect(resolveNotificationTarget('ENCUENTRO_CANCELADO', 'e1')).toEqual({ tab: 'Encuentros', screen: 'MatchDetail', params: { encuentroId: 'e1' } });
  });

  it('ENCUENTRO_DISPONIBLE navega al detalle del encuentro (donde el jugador puede unirse)', () => {
    expect(resolveNotificationTarget('ENCUENTRO_DISPONIBLE', 'e2')).toEqual({ tab: 'Encuentros', screen: 'MatchDetail', params: { encuentroId: 'e2' } });
  });

  it('ENCUENTRO_CANCELADO sin referenciaId no navega', () => {
    expect(resolveNotificationTarget('ENCUENTRO_CANCELADO', null)).toBeNull();
  });

  it('TORNEO_CANCELADO navega al detalle del torneo', () => {
    expect(resolveNotificationTarget('TORNEO_CANCELADO', 't1')).toEqual({ tab: 'Torneos', screen: 'TournamentDetail', params: { tournamentId: 't1' } });
  });

  it.each(['RESERVA_CANCELADA', 'RESERVA_DESPLAZADA', 'COMPROBANTE_CONFIRMADO', 'COMPROBANTE_RECHAZADO'] as const)('%s navega al detalle de la reserva', (tipo) => {
    expect(resolveNotificationTarget(tipo, 'r1')).toEqual({ tab: 'Canchas', screen: 'BookingDetail', params: { reservaId: 'r1' } });
  });

  it.each(['EQUIPO_DISUELTO', 'SUSCRIPCION_ACTIVADA', 'SUSCRIPCION_VENCIDA'] as const)('%s no tiene objetivo navegable', (tipo) => {
    expect(resolveNotificationTarget(tipo, 'algo')).toBeNull();
  });
});
