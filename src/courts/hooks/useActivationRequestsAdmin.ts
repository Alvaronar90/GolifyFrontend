import { useQuery } from '@tanstack/react-query';

import { listarSolicitudesActivacion } from '../api/courtsApi';
import type { EstadoSolicitudActivacion } from '../api/types';

export function useActivationRequestsAdmin(estado: EstadoSolicitudActivacion) {
  return useQuery({
    queryKey: ['courts', 'activation-requests', estado],
    queryFn: () => listarSolicitudesActivacion({ estado }),
  });
}
