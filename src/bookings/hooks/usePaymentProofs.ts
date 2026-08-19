import { useQuery } from '@tanstack/react-query';

import { obtenerComprobantes } from '../api/paymentProofsApi';
import type { EstadoComprobante } from '../api/types';

export function usePaymentProofs(canchaId: string, estado?: EstadoComprobante) {
  return useQuery({
    queryKey: ['courts', canchaId, 'payment-proofs', estado],
    queryFn: () => obtenerComprobantes(canchaId, estado),
    enabled: !!canchaId,
  });
}
