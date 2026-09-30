/** DTOs del contrato de backend citado en proposal.md (matches). */

export type Nivel = 'ENTRENAMIENTO' | 'RECREATIVO' | 'COMPETITIVO';
export type RangoEdad = 'INFANTIL' | 'JUVENIL' | 'LIBRE' | 'SENIOR' | 'PERSONALIZADO';
export type Genero = 'MASCULINO' | 'FEMENINO' | 'MIXTO';
export type TipoInvitacion = 'ABIERTA' | 'CERRADA';
export type RolEnEncuentro = 'ORGANIZADOR' | 'PARTICIPANTE';

export interface Match {
  id: string;
  organizadorId: string;
  organizadorNombre: string | null;
  organizadorFotoUrl: string | null;
  reservaId: string | null;
  canchaId: string | null;
  departamentoId: number | null;
  municipioId: number | null;
  titulo: string;
  descripcion: string | null;
  nivel: Nivel;
  cupoMaximo: number;
  cuposRestantes: number;
  inicio: string;
  fin: string;
  estado: string;
  rangoEdad: RangoEdad | null;
  edadMinima: number | null;
  edadMaxima: number | null;
  genero: Genero;
  tipoInvitacion: TipoInvitacion;
  creadoEn: string;
}

export interface Participant {
  usuarioId: string;
  nombre: string | null;
  fotoUrl: string | null;
  esOrganizador: boolean;
}

export interface CanchaEncuentro {
  id: string;
  nombre: string;
  direccion: string;
}

export interface MatchDetail extends Match {
  participantes: Participant[];
  /** `null` si el encuentro no tiene cancha vinculada. */
  cancha: CanchaEncuentro | null;
}

export interface MyMatch extends Match {
  miRol: RolEnEncuentro;
}

export interface CreateMatchRequest {
  titulo: string;
  descripcion?: string;
  nivel: Nivel;
  cupoMaximo: number;
  reservaId?: string;
  /** Con `inicio`/`fin`: el backend reserva la cancha en modalidad INFORMAL a nombre del organizador. */
  canchaId?: string;
  inicio?: string;
  fin?: string;
  departamentoId?: number;
  municipioId?: number;
  rangoEdad?: RangoEdad;
  edadMinima?: number;
  edadMaxima?: number;
  genero?: Genero;
  tipoInvitacion?: TipoInvitacion;
}

export interface CancelMatchRequest {
  cancelarReserva: boolean;
}

export interface CancelMatchResponse {
  encuentro: Match;
  reservaCancelada: boolean;
  reservaTardia: boolean | null;
}

/** Forma real de `GET /matches/{id}` y `GET /matches/mine` en el backend: el encuentro viene anidado
 * en `match`. La capa de API lo aplana a `MatchDetail`/`MyMatch`, que es lo que usan las pantallas. */
export interface MatchDetailResponse {
  match: Match;
  participantes: Participant[];
  cancha: CanchaEncuentro | null;
}

export interface MineItemResponse {
  match: Match;
  miRol: RolEnEncuentro;
}

export interface CanchaDisponible {
  id: string;
  nombre: string;
  direccion: string;
  departamentoId: number;
  municipioId: number;
}

export interface MatchesPage {
  items: Match[];
  nextCursor: string | null;
}
