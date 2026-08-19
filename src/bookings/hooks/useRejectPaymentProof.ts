import { useMutation, useQueryClient } from '@tanstack/react-query';

import { rechazarComprobante } from '../api/paymentProofsApi';

export function useRejectPaymentProof(canchaId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => rechazarComprobante(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['courts', canchaId, 'payment-proofs'] });
    },
  });
}
