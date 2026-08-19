import { useMutation, useQueryClient } from '@tanstack/react-query';

import { editarEquipo } from '../api/teamsApi';
import type { TeamFormRequest } from '../api/types';

export function useUpdateTeam(id: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (datos: TeamFormRequest) => editarEquipo(id, datos),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teams', id] });
      queryClient.invalidateQueries({ queryKey: ['teams', 'mine'] });
    },
  });
}
