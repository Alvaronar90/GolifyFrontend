import { useQuery } from '@tanstack/react-query';

import { obtenerDetalleDiaDisponibilidad } from '../api/courtsApi';

export function useAvailabilityDayDetail(canchaId: string, fecha: string | null) {
  return useQuery({
    queryKey: ['courts', 'availability', canchaId, 'day', fecha],
    queryFn: () => obtenerDetalleDiaDisponibilidad(canchaId, fecha as string),
    enabled: !!fecha,
  });
}
