import { useMutation, useQueryClient } from '@tanstack/react-query';

import { disolverEquipo } from '../api/teamsApi';

export function useDisbandTeam(id: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => disolverEquipo(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teams', id] });
      queryClient.invalidateQueries({ queryKey: ['teams', 'mine'] });
    },
  });
}
