import { useMutation } from '@tanstack/react-query';

import { registrar } from '../api/authApi';
import type { RegistroRequest } from '../api/types';

export function useRegistro() {
  return useMutation({
    mutationFn: (datos: RegistroRequest) => registrar(datos),
  });
}
