import { useQuery } from '@tanstack/react-query';

import { useSessionStore } from '../../shared/session/sessionStore';
import { obtenerMiSolicitudDueno } from '../api/courtsApi';

/** El 404 (sin solicitud enviada) se maneja en el componente, no acá — es un resultado de negocio
 * válido, no un error de red (D2 de design.md). */
export function useOwnerApplication() {
  const rol = useSessionStore((state) => state.sesion?.rol);

  return useQuery({
    queryKey: ['courts', 'owner-application', 'me'],
    queryFn: obtenerMiSolicitudDueno,
    enabled: rol === 'DUENO_CANCHA',
    retry: false,
  });
}
