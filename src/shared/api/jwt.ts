/**
 * Decodifica (sin verificar firma) el payload de un JWT emitido por el backend, para leer
 * `sub` (usuarioId) y `rol` sin una llamada de red extra — el backend ya embebe el rol en el
 * token (ver identity.JwtAuthenticationFilter), así que el cliente puede leerlo del mismo lugar.
 * Nunca usar esto como verificación de autenticidad: la firma la valida solo el backend.
 */
export interface JwtClaims {
  sub: string;
  rol: string;
  exp: number;
}

export function decodeJwt(token: string): JwtClaims {
  const payload = token.split('.')[1];
  if (!payload) {
    throw new Error('Token JWT inválido');
  }
  const normalizado = payload.replace(/-/g, '+').replace(/_/g, '/');
  const relleno = normalizado.padEnd(normalizado.length + ((4 - (normalizado.length % 4)) % 4), '=');
  const json = globalThis.atob(relleno);
  return JSON.parse(json) as JwtClaims;
}
