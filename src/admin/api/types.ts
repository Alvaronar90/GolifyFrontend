import type { EstadoEquipo } from '../../teams/api/types';
import type { EstadoTorneo } from '../../tournaments/api/types';

/** DTOs del contrato de backend citado en proposal.md (admin-panel-resumenes-filtros). */

export interface AdminPlayersSummary {
  total: number;
  basicos: number;
  premium: number;
}

export interface AdminCourtsSummary {
  total: number;
  activas: number;
  inactivas: number;
}

export type EstadoCuenta = 'ACTIVA' | 'DESACTIVADA';

export interface AdminTeamItem {
  id: string;
  nombre: string;
  estado: EstadoEquipo;
  integrantes: number;
  capitanUsuarioId: string;
  capitanNombre: string | null;
  capitanEstadoCuenta: EstadoCuenta;
}

export interface AdminTeamsPage {
  items: AdminTeamItem[];
  nextCursor: string | null;
}

export type EstadoEncuentro = 'ABIERTO' | 'CANCELADO' | 'REALIZADO' | 'SUSPENDIDO';

export interface AdminMatchItem {
  id: string;
  titulo: string;
  estado: EstadoEncuentro;
  inicio: string;
  fin: string;
}

export interface AdminMatchesPage {
  items: AdminMatchItem[];
  nextCursor: string | null;
}

export interface AdminTournamentItem {
  id: string;
  nombre: string;
  estado: EstadoTorneo;
  organizadorUsuarioId: string;
  organizadorNombre: string | null;
}

export interface AdminTournamentsPage {
  items: AdminTournamentItem[];
  nextCursor: string | null;
}
