import { apiFetch } from '../../shared/api/httpClient';
import type { PaymentMethod, PaymentMethodRequest } from './types';

export function obtenerMediosPago(canchaId: string): Promise<{ items: PaymentMethod[] }> {
  return apiFetch<{ items: PaymentMethod[] }>(`/courts/${canchaId}/payment-methods`);
}

export function publicarMedioPago(canchaId: string, datos: PaymentMethodRequest): Promise<PaymentMethod> {
  return apiFetch<PaymentMethod>(`/courts/${canchaId}/payment-methods`, {
    method: 'POST',
    body: JSON.stringify(datos),
  });
}

export function eliminarMedioPago(canchaId: string, id: string): Promise<void> {
  return apiFetch<void>(`/courts/${canchaId}/payment-methods/${id}`, { method: 'DELETE' });
}
