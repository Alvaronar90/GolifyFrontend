import { useMutation } from '@tanstack/react-query';

import { resetPassword } from '../api/authApi';
import type { ResetPasswordRequest } from '../api/types';

export function useResetPassword() {
  return useMutation({
    mutationFn: (datos: ResetPasswordRequest) => resetPassword(datos),
  });
}
