import { useQuery } from '@tanstack/react-query';

import { useSessionStore } from '../../shared/session/sessionStore';
import { obtenerMe } from '../api/authApi';

/** Habilitado solo cuando hay sesión — no tiene sentido pedir /me sin tokens (design.md D2/D3.3). */
export function useMe() {
  const sesion = useSessionStore((state) => state.sesion);

  return useQuery({
    queryKey: ['me'],
    queryFn: obtenerMe,
    enabled: !!sesion,
  });
}
