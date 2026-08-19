import { useMutation } from '@tanstack/react-query';

import { useSessionStore } from '../../shared/session/sessionStore';
import { login } from '../api/authApi';
import type { LoginRequest } from '../api/types';

export function useLogin() {
  const setSesion = useSessionStore((state) => state.setSesion);

  return useMutation({
    mutationFn: (datos: LoginRequest) => login(datos),
    onSuccess: (tokens) => setSesion(tokens),
  });
}
