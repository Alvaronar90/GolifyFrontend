import { useMutation, useQueryClient } from '@tanstack/react-query';

import { editarEstadoDiaDisponibilidad } from '../api/courtsApi';
import type { EstadoDia } from '../api/types';

export function useEditDayStatus(canchaId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ fecha, estadoDia }: { fecha: string; estadoDia: EstadoDia }) =>
      editarEstadoDiaDisponibilidad(canchaId, fecha, estadoDia),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['courts', 'availability', canchaId] });
    },
  });
}
