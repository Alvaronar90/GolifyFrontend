import { useMutation, useQueryClient } from '@tanstack/react-query';

import { activarPremium } from '../api/subscriptionsApi';

export function useActivatePremium(usuarioId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => activarPremium(usuarioId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subscriptions', usuarioId] });
    },
  });
}
