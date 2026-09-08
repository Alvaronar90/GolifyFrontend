/** DTOs del contrato de backend citado en proposal.md (teams). */

export type EstadoEquipo = 'ACTIVO' | 'DISUELTO';
export type RolEnEquipo = 'CAPITAN' | 'MIEMBRO';
export type CategoriaEquipo = 'ENTRENAMIENTO' | 'RECREATIVO' | 'COMPETITIVO';

export interface Team {
  id: string;
  capitanId: string;
  capitanNombre: string | null;
  capitanFotoUrl: string | null;
  nombre: string;
  descripcion: string | null;
  ciudad: string;
  departamento: string;
  categoria: CategoriaEquipo;
  escudoUrl: string | null;
  estado: EstadoEquipo;
  visibleEnBusqueda: boolean;
  creadoEn: string;
  actualizadoEn: string;
}

export interface TeamMember {
  usuarioId: string;
  nombre: string | null;
  fotoUrl: string | null;
  rol: RolEnEquipo;
}

export interface TeamDetail {
  equipo: Team;
  miembros: TeamMember[];
}

export interface MyTeam {
  equipo: Team;
  relacion: RolEnEquipo;
}

export interface TeamFormRequest {
  nombre: string;
  descripcion?: string;
  ciudad: string;
  departamento: string;
  categoria: CategoriaEquipo;
}

export interface TeamsPage {
  items: Team[];
  siguienteCursor: string | null;
}
