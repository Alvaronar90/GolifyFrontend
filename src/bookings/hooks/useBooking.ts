import { useQuery } from '@tanstack/react-query';

import { ApiError } from '../../shared/api/httpClient';
import { obtenerReserva } from '../api/bookingsApi';
import type { Booking } from '../api/types';

export interface BookingResult {
  disponible: boolean;
  reserva: Booking | null;
  /** Derivados de `Date.now()` en el momento del fetch, no del render (D3 de design.md: React
   * prohíbe llamar funciones impuras durante el render, incluso dentro de useMemo). Se recalculan
   * cada vez que TanStack Query pide datos nuevos — creación inicial o cada refetchInterval —
   * nunca con un timer dedicado que tickee cada segundo. */
  puedePagar: boolean;
  minutosRestantes: number;
}

function sigueEnVentanaDePago(reserva: Booking | null, ahora: number): boolean {
  if (!reserva || reserva.modalidad !== 'PROTEGIDA' || reserva.estado !== 'ACTIVA' || !reserva.ventanaPagoHasta) {
    return false;
  }
  return new Date(reserva.ventanaPagoHasta).getTime() > ahora;
}

/** Convierte el 404 de "reserva ajena o inexistente" en un resultado normal — mismo criterio que
 * useCourt/usePlayerById (D5). */
async function consultarReservaOAusente(id: string): Promise<BookingResult> {
  try {
    const reserva = await obtenerReserva(id);
    const ahora = Date.now();
    return {
      disponible: true,
      reserva,
      puedePagar: sigueEnVentanaDePago(reserva, ahora),
      minutosRestantes: reserva.ventanaPagoHasta
        ? Math.max(0, Math.round((new Date(reserva.ventanaPagoHasta).getTime() - ahora) / 60_000))
        : 0,
    };
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return { disponible: false, reserva: null, puedePagar: false, minutosRestantes: 0 };
    }
    throw error;
  }
}

export function useBooking(id: string) {
  return useQuery({
    queryKey: ['bookings', id],
    queryFn: () => consultarReservaOAusente(id),
    enabled: !!id,
    // D3: solo refresca en vivo mientras haya una ventana de pago vigente que pueda vencer —
    // cualquier otro estado es estable y no necesita polling.
    refetchInterval: (query) => (sigueEnVentanaDePago(query.state.data?.reserva ?? null, Date.now()) ? 60_000 : false),
  });
}
