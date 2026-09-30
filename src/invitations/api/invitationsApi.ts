import { apiFetch } from '../../shared/api/httpClient';
import type {
  AcceptInvitationRequest,
  EstadoInvitacion,
  Invitation,
  InvitationsPage,
  SendInvitationRequest,
  TeamInvitationBatchResponse,
  TipoObjetivoInvitacion,
} from './types';

export function enviarInvitacion(datos: SendInvitationRequest): Promise<Invitation> {
  return apiFetch<Invitation>('/invitations', {
    method: 'POST',
    body: JSON.stringify(datos),
  });
}

/** Envío a un equipo completo (fan-out) — mismo endpoint que `enviarInvitacion`, pero con
 * `equipoId` en vez de `receptorId` (design.md Decision #4 de encuentros-configuracion-avanzada). */
export function enviarInvitacionAEquipo(datos: { objetivoId: string; equipoId: string }): Promise<TeamInvitationBatchResponse> {
  return apiFetch<TeamInvitationBatchResponse>('/invitations', {
    method: 'POST',
    body: JSON.stringify({ tipoObjetivo: 'ENCUENTRO', objetivoId: datos.objetivoId, equipoId: datos.equipoId }),
  });
}

interface ObtenerBandejaParams {
  estado?: EstadoInvitacion;
  cursor?: string;
  limite?: number;
}

export function obtenerBandeja({ estado, cursor, limite }: ObtenerBandejaParams): Promise<InvitationsPage> {
  const params = new URLSearchParams();
  if (estado) {
    params.set('estado', estado);
  }
  if (cursor) {
    params.set('cursor', cursor);
  }
  if (limite) {
    params.set('limite', String(limite));
  }
  const query = params.toString();
  return apiFetch<InvitationsPage>(`/invitations${query ? `?${query}` : ''}`);
}

export function obtenerEnviadas(tipoObjetivo: TipoObjetivoInvitacion, objetivoId: string): Promise<{ items: Invitation[] }> {
  return apiFetch<{ items: Invitation[] }>(`/invitations/sent?tipoObjetivo=${tipoObjetivo}&objetivoId=${objetivoId}`);
}

/** Invitaciones recibidas por el usuario para un objetivo concreto, la más reciente primero. */
export function obtenerRecibidas(tipoObjetivo: TipoObjetivoInvitacion, objetivoId: string): Promise<{ items: Invitation[] }> {
  const params = new URLSearchParams({ tipoObjetivo, objetivoId });
  return apiFetch<{ items: Invitation[] }>(`/invitations/received?${params.toString()}`);
}

export function aceptarInvitacion(id: string, datos?: AcceptInvitationRequest): Promise<Invitation> {
  return apiFetch<Invitation>(`/invitations/${id}/accept`, {
    method: 'POST',
    body: datos ? JSON.stringify(datos) : undefined,
  });
}

export function rechazarInvitacion(id: string): Promise<Invitation> {
  return apiFetch<Invitation>(`/invitations/${id}/reject`, { method: 'POST' });
}

export function cancelarInvitacion(id: string): Promise<Invitation> {
  return apiFetch<Invitation>(`/invitations/${id}/cancel`, { method: 'POST' });
}
