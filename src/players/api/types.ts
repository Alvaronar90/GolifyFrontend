/** DTOs del contrato de backend citado en proposal.md (players, change
 * integrate-registration-player-onboarding: ciudad/departamento texto libre → departamentoId/
 * municipioId estructurados + generoBase/juegaMixto; nivelPreferido sin cambios). */

export type NivelPreferido = 'PRINCIPIANTE' | 'INTERMEDIO' | 'AVANZADO';
export type GeneroBase = 'MASCULINO' | 'FEMENINO';

export interface PlayerProfile {
  usuarioId: string;
  nombre: string | null;
  generoBase: GeneroBase | null;
  juegaMixto: boolean;
  departamentoId: number | null;
  departamentoNombre: string | null;
  municipioId: number | null;
  municipioNombre: string | null;
  nivelPreferido: NivelPreferido | null;
  fotoUrl: string | null;
  edad: number;
}

export interface UpdatePlayerRequest {
  nombre: string;
  generoBase?: GeneroBase | null;
  juegaMixto?: boolean;
  departamentoId?: number | null;
  municipioId?: number | null;
  nivelPreferido?: NivelPreferido;
  fotoUrl?: string | null;
}
