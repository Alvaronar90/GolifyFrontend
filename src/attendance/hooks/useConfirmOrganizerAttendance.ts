import { useMutation, useQueryClient } from '@tanstack/react-query';

import { confirmarAsistenciaOrganizador } from '../api/attendanceApi';
import type { ConfirmOrganizerRequest } from '../api/types';

export function useConfirmOrganizerAttendance(encuentroId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (datos: ConfirmOrganizerRequest) => confirmarAsistenciaOrganizador(encuentroId, datos),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['matches', encuentroId, 'attendance'] });
    },
  });
}
