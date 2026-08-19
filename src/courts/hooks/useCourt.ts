import { useQuery } from '@tanstack/react-query';

import { ApiError } from '../../shared/api/httpClient';
import { obtenerCancha } from '../api/courtsApi';
import type { Court } from '../api/types';

export interface CourtResult {
  disponible: boolean;
  cancha: Court | null;
}

/** Convierte el 404 de "cancha inexistente o inactiva ajena" en un resultado normal — mismo
 * criterio que usePlayerById de players. */
async function consultarCanchaODisponible(id: string): Promise<CourtResult> {
  try {
    const cancha = await obtenerCancha(id);
    return { disponible: true, cancha };
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return { disponible: false, cancha: null };
    }
    throw error;
  }
}

export function useCourt(id: string) {
  return useQuery({
    queryKey: ['courts', id],
    queryFn: () => consultarCanchaODisponible(id),
    enabled: !!id,
  });
}
