import { apiFetch } from '../../shared/api/httpClient';
import type { PlayerProfile, UpdatePlayerRequest } from './types';

export function obtenerMiPerfil(): Promise<PlayerProfile> {
  return apiFetch<PlayerProfile>('/players/me');
}

export function actualizarMiPerfil(datos: UpdatePlayerRequest): Promise<PlayerProfile> {
  return apiFetch<PlayerProfile>('/players/me', {
    method: 'PUT',
    body: JSON.stringify(datos),
  });
}

export function obtenerPerfil(usuarioId: string): Promise<PlayerProfile> {
  return apiFetch<PlayerProfile>(`/players/${usuarioId}`);
}

/** Imagen seleccionada vía expo-image-picker, ya normalizada para armar el FormData. */
export interface ArchivoImagen {
  uri: string;
  nombre: string;
  tipo: string;
}

export function subirFotoPerfil(archivo: ArchivoImagen): Promise<PlayerProfile> {
  const formData = new FormData();
  // React Native acepta este shape `{uri, name, type}` como valor de FormData.append para
  // representar un archivo — no existe `File`/`Blob` real del lado del picker.
  formData.append('archivo', { uri: archivo.uri, name: archivo.nombre, type: archivo.tipo } as unknown as Blob);

  return apiFetch<PlayerProfile>('/players/me/photo', {
    method: 'POST',
    body: formData,
  });
}
