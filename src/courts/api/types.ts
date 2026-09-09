/** DTOs del contrato de backend citado en proposal.md (courts). */

export type EstadoCancha = 'ACTIVA' | 'INACTIVA';

export type DiaSemana = 'LUNES' | 'MARTES' | 'MIERCOLES' | 'JUEVES' | 'VIERNES' | 'SABADO' | 'DOMINGO';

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

/** Disponibilidad configurable de la cancha (contrato de `cancha-disponibilidad-configurable`, ya
 * archivado en el backend). */
export type EstadoDia = 'DISPONIBLE' | 'NO_DISPONIBLE';
export type EstadoFranja = 'DISPONIBLE' | 'NO_DISPONIBLE' | 'OCUPADA';

export interface DiaDisponibilidad {
  fecha: string;
  estadoDia: EstadoDia;
}

export interface FranjaDisponibilidad {
  horaInicio: string;
  horaFin: string;
  estado: EstadoFranja;
}

export interface DetalleDiaDisponibilidad {
  fecha: string;
  estadoDia: EstadoDia;
  franjas: FranjaDisponibilidad[];
}

export interface AplicarConfiguracionBaseRequest {
  anio: number;
  meses: number[];
  diasSemana: DiaSemana[];
  horas: string[];
}

export interface AplicarConfiguracionBaseResponse {
  fechasCreadas: number;
  fechasYaExistentes: number;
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
