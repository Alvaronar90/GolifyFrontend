import { useQuery } from '@tanstack/react-query';

import { listarSolicitudesDueno } from '../api/courtsApi';
import type { EstadoSolicitudDuenoCancha } from '../api/types';

export function useOwnerApplicationsAdmin(estado: EstadoSolicitudDuenoCancha) {
  return useQuery({
    queryKey: ['courts', 'owner-applications', estado],
    queryFn: () => listarSolicitudesDueno(estado),
  });
}
