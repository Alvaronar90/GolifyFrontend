import { useMutation, useQueryClient } from '@tanstack/react-query';

import { editarTorneo } from '../api/tournamentsApi';
import type { TournamentFormRequest } from '../api/types';

export function useUpdateTournament(id: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (datos: TournamentFormRequest) => editarTorneo(id, datos),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tournaments', id] });
      queryClient.invalidateQueries({ queryKey: ['tournaments', 'mine'] });
    },
  });
}
