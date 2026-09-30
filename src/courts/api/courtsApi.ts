import { apiFetch } from '../../shared/api/httpClient';
import type {
  ActivationRequest,
  ActivationRequestsPage,
  AplicarConfiguracionBaseRequest,
  AplicarConfiguracionBaseResponse,
  Court,
  CourtFormRequest,
  CourtsPage,
  DetalleDiaDisponibilidad,
  DiaDisponibilidad,
  EstadoCancha,
  EstadoDia,
  EstadoFranja,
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

interface ListarCanchasPorEstadoParams {
  estado: EstadoCancha;
  nombre?: string;
  departamentoId?: number;
  municipioId?: number;
  cursor?: string;
  limit?: number;
}

/** Listado administrativo por estado (rol ADMIN), con nombre y ubicación (departamento/municipio)
 * como filtros opcionales — contratos de `admin-canchas-por-estado` y
 * `admin-canchas-filtro-ubicacion` del backend. */
export function listarCanchasPorEstado({
  estado,
  nombre,
  departamentoId,
  municipioId,
  cursor,
  limit,
}: ListarCanchasPorEstadoParams): Promise<CourtsPage> {
  const params = new URLSearchParams({ estado });
  if (nombre) {
    params.set('nombre', nombre);
  }
  if (departamentoId != null) {
    params.set('departamentoId', String(departamentoId));
  }
  if (municipioId != null) {
    params.set('municipioId', String(municipioId));
  }
  if (cursor) {
    params.set('cursor', cursor);
  }
  if (limit) {
    params.set('limit', String(limit));
  }
  return apiFetch<CourtsPage>(`/courts?${params.toString()}`);
}

/** Disponibilidad configurable de la cancha (contrato de `cancha-disponibilidad-configurable`, ya
 * archivado en el backend). */
export function aplicarConfiguracionBaseDisponibilidad(
  canchaId: string,
  datos: AplicarConfiguracionBaseRequest,
): Promise<AplicarConfiguracionBaseResponse> {
  return apiFetch<AplicarConfiguracionBaseResponse>(`/courts/${canchaId}/availability/base-config`, {
    method: 'POST',
    body: JSON.stringify(datos),
  });
}

export function obtenerCalendarioDisponibilidad(canchaId: string, anio: number, mes: number): Promise<{ items: DiaDisponibilidad[] }> {
  return apiFetch<{ items: DiaDisponibilidad[] }>(`/courts/${canchaId}/availability?anio=${anio}&mes=${mes}`);
}

export function obtenerDetalleDiaDisponibilidad(canchaId: string, fecha: string): Promise<DetalleDiaDisponibilidad> {
  return apiFetch<DetalleDiaDisponibilidad>(`/courts/${canchaId}/availability/${fecha}`);
}

export function editarEstadoDiaDisponibilidad(canchaId: string, fecha: string, estadoDia: EstadoDia): Promise<DetalleDiaDisponibilidad> {
  return apiFetch<DetalleDiaDisponibilidad>(`/courts/${canchaId}/availability/${fecha}`, {
    method: 'PATCH',
    body: JSON.stringify({ estadoDia }),
  });
}

export function editarFranjaDisponibilidad(
  canchaId: string,
  fecha: string,
  horaInicio: string,
  estado: EstadoFranja,
): Promise<DetalleDiaDisponibilidad> {
  return apiFetch<DetalleDiaDisponibilidad>(`/courts/${canchaId}/availability/${fecha}/slots/${horaInicio}`, {
    method: 'PUT',
    body: JSON.stringify({ estado }),
  });
}
