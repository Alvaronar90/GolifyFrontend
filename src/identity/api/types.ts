/** DTOs del contrato de backend citado en proposal.md (add-identity-auth). */

export type Rol = 'JUGADOR_BASICO' | 'DUENO_CANCHA';

export interface RegistroRequest {
  email: string;
  password: string;
  rol: Rol;
  /** Fecha ISO (YYYY-MM-DD), debe ser pasada. */
  fechaNacimiento: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface TokensResponse {
  accessToken: string;
  refreshToken: string;
  expiresInSeconds: number;
}

export interface UsuarioResponse {
  id: string;
  email: string;
  rol: string;
  estado: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  token: string;
  newPassword: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}
