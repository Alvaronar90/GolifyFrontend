import { useQuery } from '@tanstack/react-query';

import { obtenerOcupacion } from '../api/bookingsApi';

export function useCourtOccupancy(canchaId: string, fecha: string) {
  return useQuery({
    queryKey: ['bookings', 'occupancy', canchaId, fecha],
    queryFn: () => obtenerOcupacion(canchaId, fecha),
    enabled: !!canchaId && !!fecha,
  });
}
