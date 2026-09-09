import { useQuery } from '@tanstack/react-query';

import { obtenerCalendarioDisponibilidad } from '../api/courtsApi';

export function useAvailabilityCalendar(canchaId: string, anio: number, mes: number) {
  return useQuery({
    queryKey: ['courts', 'availability', canchaId, 'calendar', anio, mes],
    queryFn: () => obtenerCalendarioDisponibilidad(canchaId, anio, mes),
  });
}
