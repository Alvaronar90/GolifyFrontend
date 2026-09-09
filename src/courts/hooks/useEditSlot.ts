import { useMutation, useQueryClient } from '@tanstack/react-query';

import { editarFranjaDisponibilidad } from '../api/courtsApi';
import type { EstadoFranja } from '../api/types';

export function useEditSlot(canchaId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ fecha, horaInicio, estado }: { fecha: string; horaInicio: string; estado: EstadoFranja }) =>
      editarFranjaDisponibilidad(canchaId, fecha, horaInicio, estado),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['courts', 'availability', canchaId] });
    },
  });
}
