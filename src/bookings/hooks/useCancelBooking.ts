import { useMutation, useQueryClient } from '@tanstack/react-query';

import { cancelarReserva } from '../api/bookingsApi';

export function useCancelBooking(id: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => cancelarReserva(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings', id] });
      queryClient.invalidateQueries({ queryKey: ['bookings', 'mine'] });
    },
  });
}
