import { useMutation, useQueryClient } from '@tanstack/react-query';

import { cambiarEstadoCancha } from '../api/courtsApi';
import type { EstadoCancha } from '../api/types';

export function useUpdateCourtStatus(id: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (estado: EstadoCancha) => cambiarEstadoCancha(id, estado),
    onSuccess: () => {
      // Prefijo completo: cubre 'mine' (dueño) y 'admin' (las dos secciones de
      // CourtsAdminSearchScreen) sin tener que enumerar cada query key consumidora.
      queryClient.invalidateQueries({ queryKey: ['courts'] });
    },
  });
}
