import { useMutation, useQueryClient } from '@tanstack/react-query';

import { registrarResultado } from '../api/tournamentsApi';
import type { MatchResultRequest } from '../api/types';

export function useRegisterMatchResult(id: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ partidoId, datos }: { partidoId: string; datos: MatchResultRequest }) => registrarResultado(id, partidoId, datos),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tournaments', id] });
      queryClient.invalidateQueries({ queryKey: ['tournaments', id, 'matches'] });
      queryClient.invalidateQueries({ queryKey: ['tournaments', id, 'standings'] });
    },
  });
}
