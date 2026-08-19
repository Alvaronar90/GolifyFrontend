import { useMutation, useQueryClient } from '@tanstack/react-query';

import { crearTorneo } from '../api/tournamentsApi';
import type { TournamentFormRequest } from '../api/types';

export function useCreateTournament() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (datos: TournamentFormRequest) => crearTorneo(datos),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tournaments', 'mine'] });
    },
  });
}
