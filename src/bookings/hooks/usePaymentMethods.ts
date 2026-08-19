import { useQuery } from '@tanstack/react-query';

import { obtenerMediosPago } from '../api/paymentMethodsApi';

/** Vista de solo lectura para el jugador al declarar el pago de una reserva Protegida. */
export function usePaymentMethods(canchaId: string) {
  return useQuery({
    queryKey: ['courts', canchaId, 'payment-methods'],
    queryFn: () => obtenerMediosPago(canchaId),
    enabled: !!canchaId,
  });
}
