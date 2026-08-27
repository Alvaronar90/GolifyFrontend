/** DTOs del contrato de backend citado en proposal.md (courts). */

export type EstadoCancha = 'ACTIVA' | 'INACTIVA';

export interface Court {
  id: string;
  nombre: string;
  descripcion: string | null;
  direccion: string;
  departamentoId: number;
  departamentoNombre: string;
  municipioId: number;
  municipioNombre: string;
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
  departamentoId: number;
  municipioId: number;
}

export interface CourtsPage {
  items: Court[];
  nextCursor: string | null;
}

export type EstadoSolicitudDuenoCancha = 'PENDIENTE' | 'APROBADO' | 'RECHAZADO';

export interface OwnerApplication {
  estado: EstadoSolicitudDuenoCancha;
  creadoEn: string;
}

export interface OwnerApplicationListItem {
  usuarioId: string;
  estado: EstadoSolicitudDuenoCancha;
  creadoEn: string;
  nombre: string | null;
  fotoUrl: string | null;
}
