import { apiFetch } from '../../shared/api/httpClient';
import type {
  CancelMatchResponse,
  CanchaDisponible,
  CreateMatchRequest,
  Genero,
  Match,
  MatchDetail,
  MatchDetailResponse,
  MatchesPage,
  MineItemResponse,
  MyMatch,
  Nivel,
  RangoEdad,
} from './types';

export function crearEncuentro(datos: CreateMatchRequest): Promise<Match> {
  return apiFetch<Match>('/matches', {
    method: 'POST',
    body: JSON.stringify(datos),
  });
}

interface BuscarEncuentrosParams {
  fecha?: string;
  nivel?: Nivel;
  genero?: Genero;
  rangoEdad?: RangoEdad;
  departamentoId?: number;
  municipioId?: number;
  cursor?: string;
  limit?: number;
}

export function buscarEncuentros({
  fecha,
  nivel,
  genero,
  rangoEdad,
  departamentoId,
  municipioId,
  cursor,
  limit,
}: BuscarEncuentrosParams): Promise<MatchesPage> {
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
  if (rangoEdad) {
    params.set('rangoEdad', rangoEdad);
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
  const query = params.toString();
  return apiFetch<MatchesPage>(`/matches${query ? `?${query}` : ''}`);
}

export async function obtenerEncuentro(id: string): Promise<MatchDetail> {
  const respuesta = await apiFetch<MatchDetailResponse>(`/matches/${id}`);
  return { ...respuesta.match, participantes: respuesta.participantes, cancha: respuesta.cancha };
}

export async function obtenerMisEncuentros(): Promise<{ items: MyMatch[] }> {
  const respuesta = await apiFetch<{ items: MineItemResponse[] }>('/matches/mine');
  return { items: respuesta.items.map((item) => ({ ...item.match, miRol: item.miRol })) };
}

interface ObtenerCanchasDisponiblesParams {
  municipioId: number;
  inicio: string;
  fin: string;
}

/** `GET /courts/available`: canchas ACTIVA del municipio reservables en esa franja. */
export async function obtenerCanchasDisponibles({
  municipioId,
  inicio,
  fin,
}: ObtenerCanchasDisponiblesParams): Promise<CanchaDisponible[]> {
  const params = new URLSearchParams({ municipioId: String(municipioId), inicio, fin });
  const respuesta = await apiFetch<{ items: CanchaDisponible[] }>(`/courts/available?${params.toString()}`);
  return respuesta.items;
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
