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
  cursor?: string;
  limit?: number;
}

export function buscarEquipos({ ciudad, cursor, limit }: BuscarEquiposParams): Promise<TeamsPage> {
  const params = new URLSearchParams();
  if (ciudad) {
    params.set('ciudad', ciudad);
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
