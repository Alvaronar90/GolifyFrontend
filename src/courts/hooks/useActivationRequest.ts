import { useQuery } from '@tanstack/react-query';

import { obtenerMiSolicitudActivacion } from '../api/courtsApi';

/** El 404 (sin solicitud enviada para esta cancha) se maneja en el componente, no acá — mismo
 * criterio que useOwnerApplication. */
export function useActivationRequest(canchaId: string) {
  return useQuery({
    queryKey: ['courts', canchaId, 'activation-request', 'me'],
    queryFn: () => obtenerMiSolicitudActivacion(canchaId),
    enabled: !!canchaId,
    retry: false,
  });
}
