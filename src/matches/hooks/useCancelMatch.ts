import { useMutation, useQueryClient } from '@tanstack/react-query';

import { cancelarEncuentro } from '../api/matchesApi';

/** D3 de design.md: si la cancelación arrastró la reserva vinculada, invalida también la cache de
 * `bookings` para ese id — único punto de acoplamiento entre los dos módulos, en un solo sentido. */
export function useCancelMatch(id: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (cancelarReserva: boolean) => cancelarEncuentro(id, cancelarReserva),
    onSuccess: (respuesta) => {
      queryClient.invalidateQueries({ queryKey: ['matches', id] });
      queryClient.invalidateQueries({ queryKey: ['matches', 'mine'] });
      if (respuesta.reservaCancelada && respuesta.encuentro.reservaId) {
        queryClient.invalidateQueries({ queryKey: ['bookings', respuesta.encuentro.reservaId] });
      }
    },
  });
}
