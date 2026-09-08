/** DTOs del contrato de backend citado en proposal.md (courts). */

export type EstadoCancha = 'ACTIVA' | 'INACTIVA';

export type DiaSemana = 'LUNES' | 'MARTES' | 'MIERCOLES' | 'JUEVES' | 'VIERNES' | 'SABADO' | 'DOMINGO';

export interface HorarioAtencion {
  diaSemana: DiaSemana;
  horaInicio: string;
  horaFin: string;
}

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
  horarioAtencion: HorarioAtencion[];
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
  horarioAtencion?: HorarioAtencion[];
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

export type EstadoSolicitudActivacion = 'PENDIENTE' | 'APROBADO' | 'RECHAZADO';

export interface ActivationRequest {
  id: string;
  canchaId: string;
  estado: EstadoSolicitudActivacion;
  creadoEn: string;
  actualizadoEn?: string;
}

export interface ActivationRequestListItem {
  id: string;
  canchaId: string;
  canchaNombre: string;
  duenoUsuarioId: string;
  duenoNombre: string | null;
  estado: EstadoSolicitudActivacion;
  creadoEn: string;
}

export interface ActivationRequestsPage {
  items: ActivationRequestListItem[];
  nextCursor: string | null;
}
