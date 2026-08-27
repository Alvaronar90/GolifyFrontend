import { apiFetch } from '../../shared/api/httpClient';
import { useSessionStore } from '../../shared/session/sessionStore';
import type {
  ChangePasswordRequest,
  ForgotPasswordRequest,
  LoginRequest,
  RegistroRequest,
  ResetPasswordRequest,
  TokensResponse,
  UsuarioResponse,
} from './types';

export function registrar(datos: RegistroRequest): Promise<UsuarioResponse> {
  return apiFetch<UsuarioResponse>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(datos),
  });
}

export function login(datos: LoginRequest): Promise<TokensResponse> {
  return apiFetch<TokensResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(datos),
  });
}

/**
 * Dispara el logout en el backend con el refresh token vigente. No lanza si no hay sesión — no
 * tiene sentido invocar logout sin un refresh token que revocar (design.md D5 de add-identity-auth:
 * el llamador de todas formas limpia la sesión local sin depender del resultado de esta promesa).
 */
export function logout(): Promise<void> {
  const { sesion } = useSessionStore.getState();
  if (!sesion) {
    return Promise.resolve();
  }
  return apiFetch<void>('/auth/logout', {
    method: 'POST',
    body: JSON.stringify({ refreshToken: sesion.refreshToken }),
  });
}

export function obtenerMe(): Promise<UsuarioResponse> {
  return apiFetch<UsuarioResponse>('/me');
}

export function forgotPassword(datos: ForgotPasswordRequest): Promise<void> {
  return apiFetch<void>('/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify(datos),
  });
}

export function resetPassword(datos: ResetPasswordRequest): Promise<void> {
  return apiFetch<void>('/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify(datos),
  });
}

/** Requiere sesión — apiFetch ya agrega el Bearer automáticamente. */
export function changePassword(datos: ChangePasswordRequest): Promise<void> {
  return apiFetch<void>('/auth/change-password', {
    method: 'POST',
    body: JSON.stringify(datos),
  });
}
