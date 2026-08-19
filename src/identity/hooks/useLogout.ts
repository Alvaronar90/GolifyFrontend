import { useMutation } from '@tanstack/react-query';

import { useSessionStore } from '../../shared/session/sessionStore';
import { logout } from '../api/authApi';

/**
 * D5 de design.md (add-identity-auth): la sesión local se limpia pase lo que pase con la llamada
 * al backend (`onSettled`, no `onSuccess`) — nadie debe quedar atrapado en una sesión que ya no
 * quiere mantener solo porque la llamada de logout falló por red.
 */
export function useLogout() {
  const limpiarSesion = useSessionStore((state) => state.limpiarSesion);

  return useMutation({
    mutationFn: logout,
    onSettled: () => limpiarSesion(),
  });
}
