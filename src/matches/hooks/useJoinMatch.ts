import { useMutation, useQueryClient } from '@tanstack/react-query';

import { unirseAEncuentro } from '../api/matchesApi';

export function useJoinMatch(id: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => unirseAEncuentro(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['matches', id] });
    },
  });
}
