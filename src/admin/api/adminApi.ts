import { apiFetch } from '../../shared/api/httpClient';
import type {
  AdminCourtsSummary,
  AdminMatchesPage,
  AdminPlayersSummary,
  AdminTeamsPage,
  AdminTournamentsPage,
  EstadoCuenta,
} from './types';
import type { EstadoTorneo } from '../../tournaments/api/types';

export function obtenerResumenJugadores(): Promise<AdminPlayersSummary> {
  return apiFetch<AdminPlayersSummary>('/admin/summary/players');
}

export function obtenerResumenCanchas(): Promise<AdminCourtsSummary> {
  return apiFetch<AdminCourtsSummary>('/admin/summary/courts');
}

interface BuscarEquiposAdminParams {
  nombre?: string;
  integrantesMin?: number;
  integrantesMax?: number;
  capitanEstado?: EstadoCuenta;
  cursor?: string;
  limit?: number;
}

export function buscarEquiposAdmin({
  nombre,
  integrantesMin,
  integrantesMax,
  capitanEstado,
  cursor,
  limit,
}: BuscarEquiposAdminParams): Promise<AdminTeamsPage> {
  const params = new URLSearchParams();
  if (nombre) {
    params.set('nombre', nombre);
  }
  if (integrantesMin !== undefined) {
    params.set('integrantesMin', String(integrantesMin));
  }
  if (integrantesMax !== undefined) {
    params.set('integrantesMax', String(integrantesMax));
  }
  if (capitanEstado) {
    params.set('capitanEstado', capitanEstado);
  }
  if (cursor) {
    params.set('cursor', cursor);
  }
  if (limit) {
    params.set('limit', String(limit));
  }
  return apiFetch<AdminTeamsPage>(`/admin/teams?${params.toString()}`);
}

interface BuscarEncuentrosAdminParams {
  fecha?: string;
  horaDesde?: string;
  horaHasta?: string;
  cursor?: string;
  limit?: number;
}

export function buscarEncuentrosAdmin({
  fecha,
  horaDesde,
  horaHasta,
  cursor,
  limit,
}: BuscarEncuentrosAdminParams): Promise<AdminMatchesPage> {
  const params = new URLSearchParams();
  if (fecha) {
    params.set('fecha', fecha);
  }
  if (horaDesde) {
    params.set('horaDesde', horaDesde);
  }
  if (horaHasta) {
    params.set('horaHasta', horaHasta);
  }
  if (cursor) {
    params.set('cursor', cursor);
  }
  if (limit) {
    params.set('limit', String(limit));
  }
  return apiFetch<AdminMatchesPage>(`/admin/matches?${params.toString()}`);
}

interface BuscarTorneosAdminParams {
  nombre?: string;
  organizador?: string;
  estado?: EstadoTorneo;
  cursor?: string;
  limit?: number;
}

export function buscarTorneosAdmin({
  nombre,
  organizador,
  estado,
  cursor,
  limit,
}: BuscarTorneosAdminParams): Promise<AdminTournamentsPage> {
  const params = new URLSearchParams();
  if (nombre) {
    params.set('nombre', nombre);
  }
  if (organizador) {
    params.set('organizador', organizador);
  }
  if (estado) {
    params.set('estado', estado);
  }
  if (cursor) {
    params.set('cursor', cursor);
  }
  if (limit) {
    params.set('limit', String(limit));
  }
  return apiFetch<AdminTournamentsPage>(`/admin/tournaments?${params.toString()}`);
}
