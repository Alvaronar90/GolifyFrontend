import { useMutation, useQueryClient } from '@tanstack/react-query';

import { declararPago } from '../api/paymentProofsApi';
import type { DeclarePaymentProofRequest } from '../api/types';

export function useDeclarePaymentProof(reservaId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (datos: DeclarePaymentProofRequest) => declararPago(reservaId, datos),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings', reservaId] });
    },
  });
}
