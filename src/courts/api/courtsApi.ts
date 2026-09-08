import { apiFetch } from '../../shared/api/httpClient';
import type {
  ActivationRequest,
  ActivationRequestsPage,
  Court,
  CourtFormRequest,
  CourtsPage,
  EstadoCancha,
  EstadoSolicitudActivacion,
  EstadoSolicitudDuenoCancha,
  OwnerApplication,
  OwnerApplicationListItem,
} from './types';

interface BuscarCanchasParams {
  municipioId: number;
  cursor?: string;
  limit?: number;
}

export function buscarCanchas({ municipioId, cursor, limit }: BuscarCanchasParams): Promise<CourtsPage> {
  const params = new URLSearchParams({ municipioId: String(municipioId) });
  if (cursor) {
    params.set('cursor', cursor);
  }
  if (limit) {
    params.set('limit', String(limit));
  }
  return apiFetch<CourtsPage>(`/courts?${params.toString()}`);
}

export function obtenerCancha(id: string): Promise<Court> {
  return apiFetch<Court>(`/courts/${id}`);
}

export function obtenerMisCanchas(): Promise<{ items: Court[] }> {
  return apiFetch<{ items: Court[] }>('/courts/mine');
}

export function registrarCancha(datos: CourtFormRequest): Promise<Court> {
  return apiFetch<Court>('/courts', {
    method: 'POST',
    body: JSON.stringify(datos),
  });
}

export function editarCancha(id: string, datos: CourtFormRequest): Promise<Court> {
  return apiFetch<Court>(`/courts/${id}`, {
    method: 'PUT',
    body: JSON.stringify(datos),
  });
}

export function cambiarEstadoCancha(id: string, estado: EstadoCancha): Promise<Court> {
  return apiFetch<Court>(`/courts/${id}/estado`, {
    method: 'PATCH',
    body: JSON.stringify({ estado }),
  });
}

export function enviarSolicitudDueno(): Promise<OwnerApplication> {
  return apiFetch<OwnerApplication>('/courts/owner-applications', { method: 'POST' });
}

export function obtenerMiSolicitudDueno(): Promise<OwnerApplication> {
  return apiFetch<OwnerApplication>('/courts/owner-applications/me');
}

export function listarSolicitudesDueno(estado: EstadoSolicitudDuenoCancha): Promise<{ items: OwnerApplicationListItem[] }> {
  return apiFetch<{ items: OwnerApplicationListItem[] }>(`/courts/owner-applications?estado=${estado}`);
}

export function aprobarSolicitudDueno(usuarioId: string): Promise<void> {
  return apiFetch<void>(`/courts/owner-applications/${usuarioId}/approve`, { method: 'POST' });
}

export function rechazarSolicitudDueno(usuarioId: string): Promise<void> {
  return apiFetch<void>(`/courts/owner-applications/${usuarioId}/reject`, { method: 'POST' });
}

export function enviarSolicitudActivacion(canchaId: string): Promise<ActivationRequest> {
  return apiFetch<ActivationRequest>(`/courts/${canchaId}/activation-requests`, { method: 'POST' });
}

export function obtenerMiSolicitudActivacion(canchaId: string): Promise<ActivationRequest> {
  return apiFetch<ActivationRequest>(`/courts/${canchaId}/activation-requests/me`);
}

interface ListarSolicitudesActivacionParams {
  estado: EstadoSolicitudActivacion;
  cursor?: string;
  limit?: number;
}

export function listarSolicitudesActivacion({
  estado,
  cursor,
  limit,
}: ListarSolicitudesActivacionParams): Promise<ActivationRequestsPage> {
  const params = new URLSearchParams({ estado });
  if (cursor) {
    params.set('cursor', cursor);
  }
  if (limit) {
    params.set('limit', String(limit));
  }
  return apiFetch<ActivationRequestsPage>(`/courts/activation-requests?${params.toString()}`);
}

export function aprobarSolicitudActivacion(id: string): Promise<void> {
  return apiFetch<void>(`/courts/activation-requests/${id}/approve`, { method: 'POST' });
}

export function rechazarSolicitudActivacion(id: string): Promise<void> {
  return apiFetch<void>(`/courts/activation-requests/${id}/reject`, { method: 'POST' });
}

interface BuscarCanchasPorNombreParams {
  nombre: string;
  cursor?: string;
  limit?: number;
}

export function buscarCanchasPorNombre({ nombre, cursor, limit }: BuscarCanchasPorNombreParams): Promise<CourtsPage> {
  const params = new URLSearchParams({ nombre });
  if (cursor) {
    params.set('cursor', cursor);
  }
  if (limit) {
    params.set('limit', String(limit));
  }
  return apiFetch<CourtsPage>(`/courts?${params.toString()}`);
}
