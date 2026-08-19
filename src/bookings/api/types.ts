/** DTOs del contrato de backend citado en proposal.md (bookings). */

export type Modalidad = 'INFORMAL' | 'PROTEGIDA';
export type MedioDePago = 'NEQUI' | 'TRANSFERENCIA' | 'OTRO';
export type EstadoComprobante = 'PENDIENTE' | 'CONFIRMADO' | 'RECHAZADO';
export type TipoMedioPago = 'NEQUI' | 'CUENTA_BANCARIA' | 'OTRO';

export interface Booking {
  id: string;
  canchaId: string;
  inicio: string;
  fin: string;
  modalidad: Modalidad;
  estado: string;
  ventanaPagoHasta: string | null;
  tardia: boolean | null;
  creadoEn: string;
  titularId: string;
  titularNombre: string | null;
  titularFotoUrl: string | null;
}

export interface CreateBookingRequest {
  canchaId: string;
  inicio: string;
  fin: string;
  modalidad: Modalidad;
}

export interface OccupiedSlot {
  inicio: string;
  fin: string;
  estado: string;
  reservaId?: string;
  modalidad?: Modalidad;
  titularId?: string;
  titularNombre?: string | null;
  titularFotoUrl?: string | null;
}

export interface BookingsPage {
  items: Booking[];
  nextCursor: string | null;
}

export interface PaymentProof {
  id: string;
  reservaId: string;
  medioPago: MedioDePago;
  referencia: string;
  estado: EstadoComprobante;
  creadoEn: string;
  inicio?: string;
  fin?: string;
  titularId?: string;
  titularNombre?: string | null;
  titularFotoUrl?: string | null;
}

export interface DeclarePaymentProofRequest {
  medioPago: MedioDePago;
  referencia: string;
}

export interface PaymentMethod {
  id: string;
  tipo: TipoMedioPago;
  dato: string;
  alias: string | null;
}

export interface PaymentMethodRequest {
  tipo: TipoMedioPago;
  dato: string;
  alias?: string;
}
