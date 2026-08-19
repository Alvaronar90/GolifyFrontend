/** DTO del contrato de backend citado en proposal.md (subscriptions). */

export interface Subscription {
  usuarioId: string;
  tienePremium: boolean;
  activadaEn: string | null;
}
