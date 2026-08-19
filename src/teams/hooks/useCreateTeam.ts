import { useMutation, useQueryClient } from '@tanstack/react-query';

import { crearEquipo } from '../api/teamsApi';
import type { TeamFormRequest } from '../api/types';

export function useCreateTeam() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (datos: TeamFormRequest) => crearEquipo(datos),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teams', 'mine'] });
    },
  });
}
