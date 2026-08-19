import * as Crypto from 'expo-crypto';
import { useState } from 'react';

/** D1 de design.md: una clave por intento de reserva, regenerada solo cuando el llamador lo pide
 * explícitamente (cambio real de horario/modalidad) — un reintento automático de TanStack Query
 * reutiliza la misma `mutationFn` cerrada sobre esta clave, sin wiring adicional. */
export function useIdempotencyKey() {
  const [key, setKey] = useState(() => Crypto.randomUUID());

  return { key, regenerate: () => setKey(Crypto.randomUUID()) };
}
