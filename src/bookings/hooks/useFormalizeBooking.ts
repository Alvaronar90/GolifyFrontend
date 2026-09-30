import { useMutation, useQueryClient } from '@tanstack/react-query';

import { formalizarReserva } from '../api/bookingsApi';

export function useFormalizeBooking(id: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => formalizarReserva(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings', id] });
      queryClient.invalidateQueries({ queryKey: ['bookings', 'mine'] });
    },
  });
}
