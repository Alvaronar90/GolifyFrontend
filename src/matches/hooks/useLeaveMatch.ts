import { useMutation, useQueryClient } from '@tanstack/react-query';

import { salirDeEncuentro } from '../api/matchesApi';

export function useLeaveMatch(id: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => salirDeEncuentro(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['matches', id] });
    },
  });
}
