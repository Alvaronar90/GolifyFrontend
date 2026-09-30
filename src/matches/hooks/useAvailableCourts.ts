import { useQuery } from '@tanstack/react-query';

import { obtenerCanchasDisponibles } from '../api/matchesApi';

/** Solo consulta con municipio y una franja válida (fin posterior a inicio): el formulario de
 * encuentro recalcula la lista cada vez que cambian ubicación, fecha u horario. */
export function useAvailableCourts(municipioId: number | null, inicio: Date, fin: Date) {
  const inicioIso = inicio.toISOString();
  const finIso = fin.toISOString();
  return useQuery({
    queryKey: ['matches', 'canchas-disponibles', municipioId, inicioIso, finIso],
    queryFn: () => obtenerCanchasDisponibles({ municipioId: municipioId as number, inicio: inicioIso, fin: finIso }),
    enabled: municipioId != null && fin.getTime() > inicio.getTime(),
  });
}
