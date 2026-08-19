import { apiFetch } from '../../shared/api/httpClient';
import type { Subscription } from './types';

export function obtenerMiSuscripcion(): Promise<Subscription> {
  return apiFetch<Subscription>('/subscriptions/me');
}

export function obtenerSuscripcion(usuarioId: string): Promise<Subscription> {
  return apiFetch<Subscription>(`/subscriptions/${usuarioId}`);
}

export function activarPremium(usuarioId: string): Promise<Subscription> {
  return apiFetch<Subscription>(`/subscriptions/${usuarioId}/premium`, { method: 'POST' });
}

export function revocarPremium(usuarioId: string): Promise<Subscription> {
  return apiFetch<Subscription>(`/subscriptions/${usuarioId}/premium`, { method: 'DELETE' });
}
