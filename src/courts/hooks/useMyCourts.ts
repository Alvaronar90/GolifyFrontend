import { useQuery } from '@tanstack/react-query';

import { useSessionStore } from '../../shared/session/sessionStore';
import { obtenerMisCanchas } from '../api/courtsApi';

export function useMyCourts() {
  const rol = useSessionStore((state) => state.sesion?.rol);

  return useQuery({
    queryKey: ['courts', 'mine'],
    queryFn: obtenerMisCanchas,
    enabled: rol === 'DUENO_CANCHA',
  });
}
