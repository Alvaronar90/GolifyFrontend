import { useMutation, useQueryClient } from '@tanstack/react-query';

import { subirFotoPerfil, type ArchivoImagen } from '../api/playersApi';

export function usePlayerPhotoUpload() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (archivo: ArchivoImagen) => subirFotoPerfil(archivo),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['players', 'me'] });
    },
  });
}
