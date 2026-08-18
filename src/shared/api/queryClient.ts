import { QueryClient } from '@tanstack/react-query';

/**
 * Configuración por defecto (design.md D3/Goals de scaffold-frontend-project): reintento acotado
 * y `staleTime` corto por defecto — cada capability futura puede ajustar por query, esto es solo
 * el piso común. No se persiste cache offline-first (ver Non-Goals).
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      staleTime: 30_000,
    },
    mutations: {
      retry: 0,
    },
  },
});
