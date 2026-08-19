import { useMutation, useQueryClient } from '@tanstack/react-query';

import { confirmarComprobante } from '../api/paymentProofsApi';

export function useConfirmPaymentProof(canchaId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => confirmarComprobante(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['courts', canchaId, 'payment-proofs'] });
    },
  });
}
