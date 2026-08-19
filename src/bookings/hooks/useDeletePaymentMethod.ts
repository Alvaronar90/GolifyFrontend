import { useMutation, useQueryClient } from '@tanstack/react-query';

import { eliminarMedioPago } from '../api/paymentMethodsApi';

export function useDeletePaymentMethod(canchaId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => eliminarMedioPago(canchaId, id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['courts', canchaId, 'payment-methods'] });
    },
  });
}
