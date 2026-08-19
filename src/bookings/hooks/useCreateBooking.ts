import { useMutation, useQueryClient } from '@tanstack/react-query';

import { crearReserva } from '../api/bookingsApi';
import type { CreateBookingRequest } from '../api/types';

/** La `Idempotency-Key` la genera y regenera el llamador (useIdempotencyKey), no este hook — D1. */
export function useCreateBooking() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ datos, idempotencyKey }: { datos: CreateBookingRequest; idempotencyKey: string }) =>
      crearReserva(datos, idempotencyKey),
    onSuccess: (_reserva, { datos }) => {
      queryClient.invalidateQueries({ queryKey: ['bookings', 'occupancy', datos.canchaId] });
    },
  });
}
