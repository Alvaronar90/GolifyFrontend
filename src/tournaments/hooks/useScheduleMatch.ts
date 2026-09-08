import { useMutation, useQueryClient } from '@tanstack/react-query';

import { asignarHorarioPartido } from '../api/tournamentsApi';
import type { MatchScheduleRequest } from '../api/types';

export function useScheduleMatch(id: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ partidoId, datos }: { partidoId: string; datos: MatchScheduleRequest }) =>
      asignarHorarioPartido(id, partidoId, datos),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tournaments', id, 'matches'] });
    },
  });
}
