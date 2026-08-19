import { apiFetch } from '../../shared/api/httpClient';
import type { AttendanceRating, ConfirmOrganizerRequest, ConfirmOrganizerResponse, ConfirmSelfRequest, MatchAttendance, AttendanceRecord } from './types';

export function obtenerAsistenciaEncuentro(encuentroId: string): Promise<MatchAttendance> {
  return apiFetch<MatchAttendance>(`/matches/${encuentroId}/attendance`);
}

export function confirmarAsistenciaPropia(encuentroId: string, datos: ConfirmSelfRequest): Promise<AttendanceRecord> {
  return apiFetch<AttendanceRecord>(`/matches/${encuentroId}/attendance/self`, {
    method: 'POST',
    body: JSON.stringify(datos),
  });
}

export function confirmarAsistenciaOrganizador(encuentroId: string, datos: ConfirmOrganizerRequest): Promise<ConfirmOrganizerResponse> {
  return apiFetch<ConfirmOrganizerResponse>(`/matches/${encuentroId}/attendance/organizer`, {
    method: 'POST',
    body: JSON.stringify(datos),
  });
}

export function obtenerCalificacionAsistencia(usuarioId: string): Promise<AttendanceRating> {
  return apiFetch<AttendanceRating>(`/attendance/players/${usuarioId}`);
}
