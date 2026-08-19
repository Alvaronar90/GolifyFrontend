import { useMutation, useQueryClient } from '@tanstack/react-query';

import { revocarPremium } from '../api/subscriptionsApi';

export function useRevokePremium(usuarioId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => revocarPremium(usuarioId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subscriptions', usuarioId] });
    },
  });
}
