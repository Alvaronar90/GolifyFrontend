import { useMutation, useQueryClient } from '@tanstack/react-query';

import { expulsarMiembro } from '../api/teamsApi';

export function useExpelMember(id: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (usuarioId: string) => expulsarMiembro(id, usuarioId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teams', id] });
      queryClient.invalidateQueries({ queryKey: ['teams', 'mine'] });
    },
  });
}
