import { useMutation, useQueryClient } from '@tanstack/react-query';

import { actualizarMiPerfil } from '../api/playersApi';
import type { UpdatePlayerRequest } from '../api/types';

export function useUpdatePlayerMe() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (datos: UpdatePlayerRequest) => actualizarMiPerfil(datos),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['players', 'me'] });
    },
  });
}
