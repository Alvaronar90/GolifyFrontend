import { useMutation } from '@tanstack/react-query';

import { useSessionStore } from '../../shared/session/sessionStore';
import { changePassword } from '../api/authApi';
import type { ChangePasswordRequest } from '../api/types';

/**
 * D1 de design.md: el backend ya revoca todas las sesiones del usuario (incluida la que hizo este
 * cambio) como efecto del propio POST /auth/change-password — no tiene sentido además llamar a
 * logout() (haría un POST /auth/logout redundante con el refresh token viejo, que el backend ya
 * invalidó). Alcanza con limpiar la sesión local; RootNavigator reacciona solo y vuelve a AuthStack.
 */
export function useChangePassword() {
  const limpiarSesion = useSessionStore((state) => state.limpiarSesion);

  return useMutation({
    mutationFn: (datos: ChangePasswordRequest) => changePassword(datos),
    onSuccess: () => limpiarSesion(),
  });
}
