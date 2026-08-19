import { apiFetch } from '../../shared/api/httpClient';
import type { DeclarePaymentProofRequest, EstadoComprobante, PaymentProof } from './types';

export function declararPago(reservaId: string, datos: DeclarePaymentProofRequest): Promise<PaymentProof> {
  return apiFetch<PaymentProof>(`/bookings/${reservaId}/payment-proof`, {
    method: 'POST',
    body: JSON.stringify(datos),
  });
}

export function obtenerComprobantes(canchaId: string, estado?: EstadoComprobante): Promise<{ items: PaymentProof[] }> {
  const query = estado ? `?estado=${estado}` : '';
  return apiFetch<{ items: PaymentProof[] }>(`/courts/${canchaId}/payment-proofs${query}`);
}

export function confirmarComprobante(id: string): Promise<PaymentProof> {
  return apiFetch<PaymentProof>(`/payment-proofs/${id}/confirm`, { method: 'POST' });
}

export function rechazarComprobante(id: string): Promise<PaymentProof> {
  return apiFetch<PaymentProof>(`/payment-proofs/${id}/reject`, { method: 'POST' });
}
