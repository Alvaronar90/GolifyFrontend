import { useMutation, useQueryClient } from '@tanstack/react-query';

import { subirEscudoEquipo, type ArchivoImagen } from '../api/teamsApi';

export function useUploadTeamCrest(id: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (archivo: ArchivoImagen) => subirEscudoEquipo(id, archivo),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teams', id] });
      queryClient.invalidateQueries({ queryKey: ['teams', 'mine'] });
    },
  });
}
