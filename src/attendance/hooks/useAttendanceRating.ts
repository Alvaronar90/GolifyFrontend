import { useQuery } from '@tanstack/react-query';

import { obtenerCalificacionAsistencia } from '../api/attendanceApi';

/** Sin manejo de 404: el backend nunca lo devuelve, un jugador sin historial responde 200 con
 * contadores en 0 (D3 de design.md). */
export function useAttendanceRating(usuarioId: string) {
  return useQuery({
    queryKey: ['attendance', 'rating', usuarioId],
    queryFn: () => obtenerCalificacionAsistencia(usuarioId),
    enabled: !!usuarioId,
  });
}
