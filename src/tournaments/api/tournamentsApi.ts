import { apiFetch } from '../../shared/api/httpClient';
import type {
  Match,
  MatchResultRequest,
  MatchScheduleRequest,
  MineTournamentItem,
  StandingsEntry,
  Tournament,
  TournamentDetail,
  TournamentFormRequest,
  TournamentsPage,
} from './types';

export function crearTorneo(datos: TournamentFormRequest): Promise<Tournament> {
  return apiFetch<Tournament>('/tournaments', {
    method: 'POST',
    body: JSON.stringify(datos),
  });
}

interface BuscarTorneosParams {
  ciudad?: string;
  nombre?: string;
  categoria?: string;
  cursor?: string;
  limit?: number;
}

export function buscarTorneos({ ciudad, nombre, categoria, cursor, limit }: BuscarTorneosParams): Promise<TournamentsPage> {
  const params = new URLSearchParams();
  if (ciudad) {
    params.set('ciudad', ciudad);
  }
  if (nombre) {
    params.set('nombre', nombre);
  }
  if (categoria) {
    params.set('categoria', categoria);
  }
  if (cursor) {
    params.set('cursor', cursor);
  }
  if (limit) {
    params.set('limit', String(limit));
  }
  const query = params.toString();
  return apiFetch<TournamentsPage>(`/tournaments${query ? `?${query}` : ''}`);
}

export function obtenerTorneo(id: string): Promise<TournamentDetail> {
  return apiFetch<TournamentDetail>(`/tournaments/${id}`);
}

export function obtenerMisTorneos(): Promise<{ items: MineTournamentItem[] }> {
  return apiFetch<{ items: MineTournamentItem[] }>('/tournaments/mine');
}

export function editarTorneo(id: string, datos: TournamentFormRequest): Promise<Tournament> {
  return apiFetch<Tournament>(`/tournaments/${id}`, {
    method: 'PUT',
    body: JSON.stringify(datos),
  });
}

export function cancelarTorneo(id: string): Promise<Tournament> {
  return apiFetch<Tournament>(`/tournaments/${id}/cancel`, { method: 'POST' });
}

export function retirarEquipo(id: string, equipoId: string): Promise<{ ok: true }> {
  return apiFetch<{ ok: true }>(`/tournaments/${id}/teams/${equipoId}`, { method: 'DELETE' });
}

export function iniciarTorneo(id: string): Promise<Tournament> {
  return apiFetch<Tournament>(`/tournaments/${id}/start`, { method: 'POST' });
}

export function obtenerPartidos(id: string): Promise<{ items: Match[] }> {
  return apiFetch<{ items: Match[] }>(`/tournaments/${id}/matches`);
}

export function registrarResultado(id: string, partidoId: string, datos: MatchResultRequest): Promise<Match> {
  return apiFetch<Match>(`/tournaments/${id}/matches/${partidoId}/result`, {
    method: 'POST',
    body: JSON.stringify(datos),
  });
}

export function obtenerTabla(id: string): Promise<{ items: StandingsEntry[] }> {
  return apiFetch<{ items: StandingsEntry[] }>(`/tournaments/${id}/standings`);
}

export function asignarHorarioPartido(id: string, partidoId: string, datos: MatchScheduleRequest): Promise<Match> {
  return apiFetch<Match>(`/tournaments/${id}/matches/${partidoId}/schedule`, {
    method: 'PATCH',
    body: JSON.stringify(datos),
  });
}
