import { useMutation, useQueryClient } from '@tanstack/react-query';

import { publicarMedioPago } from '../api/paymentMethodsApi';
import type { PaymentMethodRequest } from '../api/types';

export function usePublishPaymentMethod(canchaId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (datos: PaymentMethodRequest) => publicarMedioPago(canchaId, datos),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['courts', canchaId, 'payment-methods'] });
    },
  });
}
