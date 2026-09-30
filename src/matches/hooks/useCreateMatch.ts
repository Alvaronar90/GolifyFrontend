import { useMutation, useQueryClient } from '@tanstack/react-query';

import { crearEncuentro } from '../api/matchesApi';
import type { CreateMatchRequest } from '../api/types';

export function useCreateMatch() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (datos: CreateMatchRequest) => crearEncuentro(datos),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['matches', 'mine'] });
      queryClient.invalidateQueries({ queryKey: ['matches', 'canchas-disponibles'] });
      queryClient.invalidateQueries({ queryKey: ['bookings', 'mine'] });
    },
  });
}
