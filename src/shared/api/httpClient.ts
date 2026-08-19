import { useSessionStore } from '../session/sessionStore';

const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8080';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    /** Código de error de `invitations` (`{codigo, mensaje}`) — el resto de la API usa `{error}`
     * sin código, donde esto queda `undefined`. Varios 409 de invitations comparten el mismo
     * status (cupo lleno / ya participa / duplicada), así que solo el status no alcanza para
     * distinguirlos; las pantallas de esa capability revisan este campo. */
    public codigo?: string,
  ) {
    super(message);
  }
}

/**
 * Registra un callback para cuando la sesión expira de verdad (refresh también falló). La
 * navegación lo registra para redirigir al stack de auth, sin que httpClient dependa directamente
 * de React Navigation (design.md D3 de scaffold-frontend-project).
 */
let onAuthExpired: (() => void) | null = null;
export function setOnAuthExpired(callback: () => void) {
  onAuthExpired = callback;
}

interface TokensResponse {
  accessToken: string;
  refreshToken: string;
}

// Varias requests en paralelo que reciben 401 al mismo tiempo deben compartir un único refresh,
// no disparar uno por cada una.
let refreshEnCurso: Promise<string | null> | null = null;

async function refrescarToken(): Promise<string | null> {
  const { sesion, setSesion, limpiarSesion } = useSessionStore.getState();
  if (!sesion) {
    return null;
  }
  const response = await fetch(`${API_URL}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken: sesion.refreshToken }),
  });
  if (!response.ok) {
    await limpiarSesion();
    return null;
  }
  const tokens = (await response.json()) as TokensResponse;
  await setSesion(tokens);
  return tokens.accessToken;
}

/**
 * Cliente HTTP base (design.md D3 de scaffold-frontend-project): agrega el access token, y ante
 * un 401 intenta un único refresh antes de reintentar la request original. Si el refresh también
 * falla, limpia la sesión y notifica a `onAuthExpired`. Es el `queryFn`/`mutationFn` base que usan
 * todos los hooks de TanStack Query — ningún otro lugar de la app debe llamar a `fetch` directo.
 */
export async function apiFetch<T>(path: string, init: RequestInit = {}, yaReintentado = false): Promise<T> {
  const { sesion } = useSessionStore.getState();
  const headers = new Headers(init.headers);
  // `FormData` (subida multipart) no debe llevar un Content-Type fijo — fetch genera el suyo
  // propio con el boundary correcto; fijarlo a mano rompe el parseo del lado servidor (D1).
  const esFormData = typeof FormData !== 'undefined' && init.body instanceof FormData;
  if (!esFormData) {
    headers.set('Content-Type', 'application/json');
  }
  if (sesion) {
    headers.set('Authorization', `Bearer ${sesion.accessToken}`);
  }

  const response = await fetch(`${API_URL}${path}`, { ...init, headers });

  if (response.status === 401 && !yaReintentado) {
    refreshEnCurso ??= refrescarToken().finally(() => {
      refreshEnCurso = null;
    });
    const nuevoToken = await refreshEnCurso;
    if (nuevoToken) {
      return apiFetch<T>(path, init, true);
    }
    onAuthExpired?.();
    throw new ApiError(401, 'Sesión expirada');
  }

  if (!response.ok) {
    const cuerpo = await response.json().catch(() => null);
    throw new ApiError(response.status, cuerpo?.error ?? cuerpo?.mensaje ?? 'Error de red', cuerpo?.codigo);
  }

  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}
