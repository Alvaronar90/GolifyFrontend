import { useMutation, useQueryClient } from '@tanstack/react-query';

import { confirmarAsistenciaPropia } from '../api/attendanceApi';

export function useConfirmOwnAttendance(encuentroId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (asistio: boolean) => confirmarAsistenciaPropia(encuentroId, { asistio }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['matches', encuentroId, 'attendance'] });
    },
  });
}
