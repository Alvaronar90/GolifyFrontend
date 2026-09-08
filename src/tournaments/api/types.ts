/** DTOs del contrato de backend citado en proposal.md (tournaments) más la extensión de
 * add-tournament-brackets (formato, partidos, resultados, tabla de posiciones). */

export type EstadoTorneo = 'ABIERTO' | 'SUSPENDIDO' | 'CANCELADO' | 'EN_CURSO' | 'FINALIZADO';

export type FormatoTorneo = 'ELIMINACION_SIMPLE' | 'TODOS_CONTRA_TODOS';

export type CategoriaTorneo = 'ENTRENAMIENTO' | 'RECREATIVO' | 'COMPETITIVO';

export type RolEnTorneo = 'ORGANIZADOR' | 'INSCRITO';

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
  formato: FormatoTorneo;
  categoria: CategoriaTorneo;
  equiposInscritos: number;
}

export interface MineTournamentItem {
  torneo: Tournament;
  roles: RolEnTorneo[];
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
  formato: FormatoTorneo;
  categoria: CategoriaTorneo;
}

export interface TournamentsPage {
  items: Tournament[];
  siguienteCursor: string | null;
}

export type EstadoPartido = 'PENDIENTE' | 'JUGADO' | 'BYE';

export interface Match {
  id: string;
  ronda: number;
  posicion: number;
  equipoAId: string | null;
  equipoANombre: string | null;
  equipoBId: string | null;
  equipoBNombre: string | null;
  estado: EstadoPartido;
  golesEquipoA: number | null;
  golesEquipoB: number | null;
  ganadorEquipoId: string | null;
  ganadorEquipoNombre: string | null;
  canchaId: string | null;
  inicio: string | null;
  fin: string | null;
}

export interface MatchResultRequest {
  golesEquipoA: number;
  golesEquipoB: number;
  ganadorEquipoId?: string;
}

export interface MatchScheduleRequest {
  canchaId: string;
  inicio: string;
  fin: string;
}

export interface StandingsEntry {
  equipoId: string;
  equipoNombre: string;
  partidosJugados: number;
  ganados: number;
  empatados: number;
  perdidos: number;
  golesFavor: number;
  golesContra: number;
  diferencia: number;
  puntos: number;
}
