import { apiFetch } from '../../shared/api/httpClient';
import type { Booking, BookingsPage, CreateBookingRequest, OccupiedSlot } from './types';

export function crearReserva(datos: CreateBookingRequest, idempotencyKey: string): Promise<Booking> {
  return apiFetch<Booking>('/bookings', {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify(datos),
  });
}

export function cancelarReserva(id: string): Promise<Booking> {
  return apiFetch<Booking>(`/bookings/${id}/cancel`, { method: 'POST' });
}

interface ObtenerMisReservasParams {
  cursor?: string;
  limit?: number;
}

export function obtenerMisReservas({ cursor, limit }: ObtenerMisReservasParams = {}): Promise<BookingsPage> {
  const params = new URLSearchParams();
  if (cursor) {
    params.set('cursor', cursor);
  }
  if (limit) {
    params.set('limit', String(limit));
  }
  const query = params.toString();
  return apiFetch<BookingsPage>(`/bookings/mine${query ? `?${query}` : ''}`);
}

export function obtenerReserva(id: string): Promise<Booking> {
  return apiFetch<Booking>(`/bookings/${id}`);
}

export function obtenerOcupacion(canchaId: string, fecha: string): Promise<{ items: OccupiedSlot[] }> {
  return apiFetch<{ items: OccupiedSlot[] }>(`/courts/${canchaId}/bookings?fecha=${fecha}`);
}
