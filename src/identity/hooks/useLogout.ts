import { useMutation } from '@tanstack/react-query';

import { useSessionStore } from '../../shared/session/sessionStore';
import { darDeBajaDispositivo } from '../../notifications/api/notificationsApi';
import { logout } from '../api/authApi';

/**
 * D5 de design.md (add-identity-auth): la sesión local se limpia pase lo que pase con la llamada
 * al backend (`onSettled`, no `onSuccess`) — nadie debe quedar atrapado en una sesión que ya no
 * quiere mantener solo porque la llamada de logout falló por red. La baja del dispositivo (D2 de
 * add-notifications-core) es igual de best-effort: si falla, el logout local sigue su curso igual.
 */
export function useLogout() {
  const limpiarSesion = useSessionStore((state) => state.limpiarSesion);

  return useMutation({
    mutationFn: logout,
    onSettled: async () => {
      const token = useSessionStore.getState().dispositivoToken;
      if (token) {
        try {
          await darDeBajaDispositivo(token);
        } catch {
          // Ignorado deliberadamente: la baja del dispositivo nunca debe bloquear el logout local.
        }
      }
      await limpiarSesion();
    },
  });
}
