import { apiFetch } from '../../shared/api/httpClient';
import type { Notification, NotificationsPage, RegisterDeviceRequest } from './types';

interface ObtenerNotificacionesParams {
  leida?: boolean;
  cursor?: string;
  limit?: number;
}

export function obtenerNotificaciones({ leida, cursor, limit }: ObtenerNotificacionesParams): Promise<NotificationsPage> {
  const params = new URLSearchParams();
  if (leida !== undefined) {
    params.set('leida', String(leida));
  }
  if (cursor) {
    params.set('cursor', cursor);
  }
  if (limit) {
    params.set('limit', String(limit));
  }
  const query = params.toString();
  return apiFetch<NotificationsPage>(`/notifications${query ? `?${query}` : ''}`);
}

export function marcarLeida(id: string): Promise<Notification> {
  return apiFetch<Notification>(`/notifications/${id}/read`, { method: 'POST' });
}

export function registrarDispositivo(datos: RegisterDeviceRequest): Promise<{ id: string; usuarioId: string; token: string; plataforma: string; creadoEn: string; actualizadoEn: string }> {
  return apiFetch(`/notifications/devices`, {
    method: 'POST',
    body: JSON.stringify(datos),
  });
}

export function darDeBajaDispositivo(token: string): Promise<{ ok: true }> {
  return apiFetch<{ ok: true }>(`/notifications/devices/${token}`, { method: 'DELETE' });
}
