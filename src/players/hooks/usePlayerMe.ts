import { useQuery } from '@tanstack/react-query';

import { useSessionStore } from '../../shared/session/sessionStore';
import { obtenerMiPerfil } from '../api/playersApi';

/** Habilitado solo cuando hay sesión — mismo patrón que useMe de identity. */
export function usePlayerMe() {
  const sesion = useSessionStore((state) => state.sesion);

  return useQuery({
    queryKey: ['players', 'me'],
    queryFn: obtenerMiPerfil,
    enabled: !!sesion,
  });
}
