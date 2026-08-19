import { useMutation, useQueryClient } from '@tanstack/react-query';

import { cancelarTorneo } from '../api/tournamentsApi';

export function useCancelTournament(id: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => cancelarTorneo(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tournaments', id] });
      queryClient.invalidateQueries({ queryKey: ['tournaments', 'mine'] });
    },
  });
}
