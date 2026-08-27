import { useMutation } from '@tanstack/react-query';

import { forgotPassword } from '../api/authApi';
import type { ForgotPasswordRequest } from '../api/types';

export function useForgotPassword() {
  return useMutation({
    mutationFn: (datos: ForgotPasswordRequest) => forgotPassword(datos),
  });
}
