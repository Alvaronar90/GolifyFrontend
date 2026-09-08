import { apiFetch } from '../../shared/api/httpClient';
import type {
  CancelMatchResponse,
  CreateMatchRequest,
  Genero,
  MatchDetail,
  MatchesPage,
  MyMatch,
  Nivel,
} from './types';

export function crearEncuentro(datos: CreateMatchRequest): Promise<MatchDetail> {
  return apiFetch<MatchDetail>('/matches', {
    method: 'POST',
    body: JSON.stringify(datos),
  });
}

interface BuscarEncuentrosParams {
  fecha?: string;
  nivel?: Nivel;
  genero?: Genero;
  cursor?: string;
  limit?: number;
}

export function buscarEncuentros({ fecha, nivel, genero, cursor, limit }: BuscarEncuentrosParams): Promise<MatchesPage> {
  const params = new URLSearchParams();
  if (fecha) {
    params.set('fecha', fecha);
  }
  if (nivel) {
    params.set('nivel', nivel);
  }
  if (genero) {
    params.set('genero', genero);
  }
  if (cursor) {
    params.set('cursor', cursor);
  }
  if (limit) {
    params.set('limit', String(limit));
  }
  const query = params.toString();
  return apiFetch<MatchesPage>(`/matches${query ? `?${query}` : ''}`);
}

export function obtenerEncuentro(id: string): Promise<MatchDetail> {
  return apiFetch<MatchDetail>(`/matches/${id}`);
}

export function obtenerMisEncuentros(): Promise<{ items: MyMatch[] }> {
  return apiFetch<{ items: MyMatch[] }>('/matches/mine');
}

export function unirseAEncuentro(id: string): Promise<MatchDetail> {
  return apiFetch<MatchDetail>(`/matches/${id}/join`, { method: 'POST' });
}

export function salirDeEncuentro(id: string): Promise<MatchDetail> {
  return apiFetch<MatchDetail>(`/matches/${id}/leave`, { method: 'POST' });
}

export function cancelarEncuentro(id: string, cancelarReserva: boolean): Promise<CancelMatchResponse> {
  return apiFetch<CancelMatchResponse>(`/matches/${id}/cancel`, {
    method: 'POST',
    body: JSON.stringify({ cancelarReserva }),
  });
}
