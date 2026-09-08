import { apiFetch } from '../../shared/api/httpClient';
import type { MyTeam, Team, TeamDetail, TeamFormRequest, TeamsPage } from './types';

export function crearEquipo(datos: TeamFormRequest): Promise<Team> {
  return apiFetch<Team>('/teams', {
    method: 'POST',
    body: JSON.stringify(datos),
  });
}

interface BuscarEquiposParams {
  ciudad?: string;
  departamento?: string;
  categoria?: string;
  nombre?: string;
  cursor?: string;
  limit?: number;
}

export function buscarEquipos({ ciudad, departamento, categoria, nombre, cursor, limit }: BuscarEquiposParams): Promise<TeamsPage> {
  const params = new URLSearchParams();
  if (ciudad) {
    params.set('ciudad', ciudad);
  }
  if (departamento) {
    params.set('departamento', departamento);
  }
  if (categoria) {
    params.set('categoria', categoria);
  }
  if (nombre) {
    params.set('nombre', nombre);
  }
  if (cursor) {
    params.set('cursor', cursor);
  }
  if (limit) {
    params.set('limit', String(limit));
  }
  const query = params.toString();
  return apiFetch<TeamsPage>(`/teams${query ? `?${query}` : ''}`);
}

/** Imagen seleccionada vía expo-image-picker, ya normalizada para armar el FormData — mismo shape
 * que `players.ArchivoImagen`. */
export interface ArchivoImagen {
  uri: string;
  nombre: string;
  tipo: string;
}

export function subirEscudoEquipo(id: string, archivo: ArchivoImagen): Promise<Team> {
  const formData = new FormData();
  formData.append('archivo', { uri: archivo.uri, name: archivo.nombre, type: archivo.tipo } as unknown as Blob);

  return apiFetch<Team>(`/teams/${id}/escudo`, {
    method: 'POST',
    body: formData,
  });
}

export function obtenerEquipo(id: string): Promise<TeamDetail> {
  return apiFetch<TeamDetail>(`/teams/${id}`);
}

export function obtenerMisEquipos(): Promise<{ items: MyTeam[] }> {
  return apiFetch<{ items: MyTeam[] }>('/teams/mine');
}

export function editarEquipo(id: string, datos: TeamFormRequest): Promise<Team> {
  return apiFetch<Team>(`/teams/${id}`, {
    method: 'PUT',
    body: JSON.stringify(datos),
  });
}

export function salirDeEquipo(id: string): Promise<Team> {
  return apiFetch<Team>(`/teams/${id}/leave`, { method: 'POST' });
}

export function expulsarMiembro(id: string, usuarioId: string): Promise<Team> {
  return apiFetch<Team>(`/teams/${id}/members/${usuarioId}`, { method: 'DELETE' });
}

export function disolverEquipo(id: string): Promise<Team> {
  return apiFetch<Team>(`/teams/${id}/disband`, { method: 'POST' });
}
