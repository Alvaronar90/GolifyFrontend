import { useQuery } from '@tanstack/react-query';

import { obtenerAsistenciaEncuentro } from '../api/attendanceApi';

/** `activo` evita consultar para encuentros que todavía no están REALIZADO — un usuario que no
 * participó ni organiza puede estar viendo un encuentro ABIERTO ajeno, donde este endpoint
 * respondería 403 sin necesidad. */
export function useMatchAttendance(encuentroId: string, activo: boolean) {
  return useQuery({
    queryKey: ['matches', encuentroId, 'attendance'],
    queryFn: () => obtenerAsistenciaEncuentro(encuentroId),
    enabled: !!encuentroId && activo,
  });
}
