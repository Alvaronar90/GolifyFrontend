import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { PaperProvider } from 'react-native-paper';

/**
 * Wrapper común de tests: cada test recibe un QueryClient nuevo (sin cache compartido, sin
 * reintentos). `render()` de esta versión de React Native Testing Library es asíncrono — este
 * helper también lo es, los call sites deben `await`arlo. Devuelve también el `queryClient` usado
 * (además de todo lo que ya devuelve `render()`) para tests que necesitan disparar una
 * invalidación/refetch manualmente (p. ej. simular que otra pantalla invalidó la misma query).
 */
export async function renderWithProviders(ui: ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const resultado = await render(
    <PaperProvider>
      <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>
    </PaperProvider>,
  );
  return { ...resultado, queryClient };
}

/** Construye un JWT sin firmar válido para `decodeJwt` (sub/rol/exp) — no se verifica firma en cliente. */
export function crearJwtDePrueba(claims: { sub: string; rol: string; exp?: number }): string {
  const header = base64url({ alg: 'none', typ: 'JWT' });
  const payload = base64url({ exp: Math.floor(Date.now() / 1000) + 900, ...claims });
  return `${header}.${payload}.firma-de-prueba`;
}

function base64url(valor: unknown): string {
  const json = JSON.stringify(valor);
  return globalThis.btoa(json).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
