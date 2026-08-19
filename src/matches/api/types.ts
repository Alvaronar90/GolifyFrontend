/** DTOs del contrato de backend citado en proposal.md (matches). */

export type Nivel = 'PRINCIPIANTE' | 'INTERMEDIO' | 'AVANZADO';
export type RolEnEncuentro = 'ORGANIZADOR' | 'PARTICIPANTE';

export interface Match {
  id: string;
  organizadorId: string;
  organizadorNombre: string | null;
  organizadorFotoUrl: string | null;
  reservaId: string | null;
  canchaId: string | null;
  titulo: string;
  descripcion: string | null;
  nivel: Nivel;
  cupoMaximo: number;
  cuposRestantes: number;
  inicio: string;
  fin: string;
  estado: string;
  creadoEn: string;
}

export interface Participant {
  usuarioId: string;
  nombre: string | null;
  fotoUrl: string | null;
  esOrganizador: boolean;
}

export interface MatchDetail extends Match {
  participantes: Participant[];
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
  inicio?: string;
  fin?: string;
}

export interface CancelMatchRequest {
  cancelarReserva: boolean;
}

export interface CancelMatchResponse {
  encuentro: Match;
  reservaCancelada: boolean;
  reservaTardia: boolean | null;
}

export interface MatchesPage {
  items: Match[];
  nextCursor: string | null;
}
