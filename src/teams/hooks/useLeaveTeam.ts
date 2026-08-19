import { useMutation, useQueryClient } from '@tanstack/react-query';

import { salirDeEquipo } from '../api/teamsApi';

export function useLeaveTeam(id: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => salirDeEquipo(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teams', id] });
      queryClient.invalidateQueries({ queryKey: ['teams', 'mine'] });
    },
  });
}
