## Context

`src/bookings/index.ts` is an empty stub. `courts` already established two reusable patterns this
change builds directly on: a nested native stack under a tab (`CourtsStack`, `ProfileStack`) and
cursor pagination via `useInfiniteQuery` (`useCourtsSearch`). The booking flow's natural entry point
is `CourtDetailScreen` (courts) — this change adds a "Reservar" button there rather than inventing a
separate navigation path. See proposal.md for the full API contract and the scope decisions
(no live-ticking countdown, no calendar-grid slot picker, no payment-gateway integration).

## Goals / Non-Goals

**Goals:**
- Reuse `courts`' patterns (nested stack, cursor pagination, `useCourt`-style 404-as-data hook)
  rather than inventing new ones for a capability that structurally mirrors it.
- Make the Idempotency-Key contract (new key per user-initiated attempt, same key on automatic
  retry) explicit and centralized in one hook, not left to each call site to get right.

**Non-Goals:**
- Live-ticking payment countdown, calendar/grid slot picker, real payment gateway — all explicit
  Non-Goals in proposal.md.
- Reacting to the backend's domain events (`ReservaDesplazada`, etc.) — they have "no listeners yet"
  per the backend's own design.md; nothing for this change to consume.

## Decisions

**D1 — `Idempotency-Key` lives in the booking-creation hook, generated once per form mount and
regenerated only when the user changes the slot/modality, not by the mutation itself.**
`useCreateBooking` exposes `{ mutate, mutateAsync, idempotencyKey, regenerateKey }`; the screen
calls `regenerateKey()` whenever `canchaId`/`inicio`/`fin`/`modalidad` change (a genuinely new
attempt), and the same key is sent automatically on TanStack Query's own retry of a failed/timed-out
mutation (retries reuse whatever `mutationFn` closed over, so no extra wiring is needed for that
half of the requirement). Generated with `Crypto.randomUUID()` (`expo-crypto`) — cryptographic
randomness isn't required for an idempotency key, but it's already the platform-provided UUID
source and avoids a second, weaker UUID implementation living in the app.

**D2 — Occupied-slots list is read-only reference data, not a picker.**
`useCourtOccupancy(canchaId, fecha)` (`useQuery`) just renders "Ocupado: 18:00–19:00, ..." above two
plain time inputs (reusing `@react-native-community/datetimepicker`, already in the app for
`RegistroScreen`'s birthdate field, in `mode="time"`). The 409 from the backend remains the actual
correctness guarantee (documented in the backend's own design.md: the exclusion constraint is the
final arbiter under concurrency) — a fancier picker would only improve convenience, not correctness,
so it's deferred (proposal.md Non-Goals).

**D3 — Payment countdown computed on render + `refetchInterval`, not a ticking timer.**
`BookingDetailScreen` derives "tiempo restante" from `ventanaPagoHasta - Date.now()` at render time;
`useBooking(id)` sets a `refetchInterval` (60s) *only* while the booking is `PROTEGIDA`+`ACTIVA`
with a future `ventanaPagoHasta` (stops once it expires, gets confirmed, or is cancelled) so the
displayed state — including the eventual flip to `EXPIRADA` — stays close to real without a
dedicated `setInterval`/re-render-every-second component.

**D4 — Payment methods and payment proofs are per-court screens reached from `MyCourtsScreen`, not
from `CourtFormScreen`.** They're operational (day-to-day: publish a payment method once, confirm
comprobantes repeatedly) rather than part of the court's own editable fields (name, address, ...) —
mixing them into `CourtFormScreen` would conflate "edit this court's static data" with "manage this
court's ongoing payment operations". Two new buttons per item in `MyCourtsScreen`'s list ("Medios de
pago", "Comprobantes") route to their own screens in `CourtsStack`.

**D5 — `useBooking(id)` mirrors `useCourt`'s 404-as-data pattern (`{ disponible, reserva }`), not a
raw error.** Same rationale as `add-courts-core`'s D-equivalent: the spec explicitly wants "reserva
no disponible" treated as a distinct state, not folded into the generic network-error path.

**Manejo de estado:** TanStack Query for all server state (occupancy, booking detail/history,
payment proofs, payment methods, all mutations), same `apiFetch` integration point as every other
module — this change adds a header (`Idempotency-Key`) via `init.headers` on one specific call, not
a new client capability (unlike `add-players-core`'s `FormData` extension).

## Risks / Trade-offs

- [D2's manual time-entry lets a user pick an already-occupied slot despite the read-only list being
  visible] → acceptable: the backend's `409` is the real guard (Risk already accepted at the API
  design level, per its own design.md), and the UI explicitly refreshes occupancy on `409` so the
  user immediately sees why.
- [D3's 60s `refetchInterval` means the countdown can be up to a minute stale] → acceptable for a
  countdown whose purpose is "don't forget to pay soon", not a precise timer; the authoritative
  transition to `EXPIRADA` still comes from the server, never computed client-side.
- [D4 adds two more nested routes to `CourtsStack`, growing an already-multi-screen stack] →
  consistent with the existing pattern (mirrors how `courts` itself nested 3 routes under one tab);
  splitting bookings into their own tab was considered and rejected to keep the 5-tab limit already
  established by the app's IA.
