import { useMutation, useQueryClient } from '@tanstack/react-query';

import { retirarEquipo } from '../api/tournamentsApi';

export function useWithdrawTeam(id: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (equipoId: string) => retirarEquipo(id, equipoId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tournaments', id] });
    },
  });
}
