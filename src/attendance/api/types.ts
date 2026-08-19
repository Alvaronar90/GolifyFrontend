/** DTOs del contrato de backend citado en proposal.md (attendance). */

export type EstadoFinalAsistencia = 'PENDIENTE' | 'ASISTIO' | 'NO_ASISTIO' | 'DISCREPANCIA_NO_CONFIRMADO';

export interface AttendanceRecord {
  usuarioId: string;
  confirmadoJugador: boolean | null;
  confirmadoOrganizador: boolean | null;
  estadoFinal: EstadoFinalAsistencia;
}

export interface MatchAttendance {
  encuentroId: string;
  registros: AttendanceRecord[];
}

export interface ConfirmSelfRequest {
  asistio: boolean;
}

export interface ConfirmOrganizerRequest {
  registros: { usuarioId: string; asistio: boolean }[];
}

export interface ConfirmOrganizerResponse {
  actualizados: string[];
  conflictos: string[];
}

export interface AttendanceRating {
  usuarioId: string;
  totalConvocatorias: number;
  totalAsistencias: number;
  totalDiscrepancias: number;
  porcentajeAsistencia: number;
}
