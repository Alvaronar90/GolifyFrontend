import { apiFetch } from '../../shared/api/httpClient';
import type { Court, CourtFormRequest, CourtsPage, EstadoCancha } from './types';

interface BuscarCanchasParams {
  ciudad: string;
  cursor?: string;
  limit?: number;
}

export function buscarCanchas({ ciudad, cursor, limit }: BuscarCanchasParams): Promise<CourtsPage> {
  const params = new URLSearchParams({ ciudad });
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
