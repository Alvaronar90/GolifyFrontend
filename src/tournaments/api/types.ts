/** DTOs del contrato de backend citado en proposal.md (tournaments). Cuadros/resultados/tabla de
 * posiciones diferidos a add-tournament-brackets. */

export type EstadoTorneo = 'ABIERTO' | 'SUSPENDIDO' | 'CANCELADO' | 'EN_CURSO' | 'FINALIZADO';

export interface Tournament {
  id: string;
  organizadorId: string;
  organizadorNombre: string | null;
  organizadorFotoUrl: string | null;
  nombre: string;
  descripcion: string | null;
  ciudad: string;
  departamento: string;
  fechaInicio: string;
  cupoMaximoEquipos: number;
  estado: EstadoTorneo;
  equiposInscritos: number;
}

export interface InscribedTeam {
  equipoId: string;
  nombre: string;
  capitanId: string;
  capitanNombre: string | null;
  capitanFotoUrl: string | null;
  inscritoEn: string;
}

export interface TournamentDetail extends Tournament {
  equipos: InscribedTeam[];
}

export interface TournamentFormRequest {
  nombre: string;
  descripcion?: string;
  ciudad: string;
  departamento: string;
  fechaInicio: string;
  cupoMaximoEquipos: number;
}

export interface TournamentsPage {
  items: Tournament[];
  nextCursor: string | null;
}
