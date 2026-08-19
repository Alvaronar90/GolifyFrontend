/** DTOs del contrato de backend citado en proposal.md (courts). */

export type EstadoCancha = 'ACTIVA' | 'INACTIVA';

export interface Court {
  id: string;
  nombre: string;
  descripcion: string | null;
  direccion: string;
  ciudad: string;
  departamento: string;
  estado: EstadoCancha;
  creadoEn: string;
  actualizadoEn?: string;
  duenoUsuarioId: string;
  duenoNombre: string | null;
  duenoFotoUrl: string | null;
}

export interface CourtFormRequest {
  nombre: string;
  descripcion?: string;
  direccion: string;
  ciudad: string;
  departamento: string;
}

export interface CourtsPage {
  items: Court[];
  nextCursor: string | null;
}
