import { useMutation, useQueryClient } from '@tanstack/react-query';

import { iniciarTorneo } from '../api/tournamentsApi';

export function useStartTournament(id: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => iniciarTorneo(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tournaments', id] });
      queryClient.invalidateQueries({ queryKey: ['tournaments', id, 'matches'] });
    },
  });
}
