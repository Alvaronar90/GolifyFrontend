import { useMutation, useQueryClient } from '@tanstack/react-query';

import { aplicarConfiguracionBaseDisponibilidad } from '../api/courtsApi';
import type { AplicarConfiguracionBaseRequest } from '../api/types';

export function useApplyBaseConfig(canchaId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (datos: AplicarConfiguracionBaseRequest) => aplicarConfiguracionBaseDisponibilidad(canchaId, datos),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['courts', 'availability', canchaId] });
    },
  });
}
