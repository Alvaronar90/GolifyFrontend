/** DTOs del contrato de backend citado en proposal.md (players). */

export type NivelPreferido = 'PRINCIPIANTE' | 'INTERMEDIO' | 'AVANZADO';

export interface PlayerProfile {
  usuarioId: string;
  nombre: string | null;
  ciudad: string | null;
  departamento: string | null;
  nivelPreferido: NivelPreferido | null;
  fotoUrl: string | null;
  edad: number;
}

export interface UpdatePlayerRequest {
  nombre: string;
  ciudad?: string;
  departamento?: string;
  nivelPreferido?: NivelPreferido;
}
