## Context

`src/tournaments/index.ts` doesn't exist yet; the "Torneos" tab renders a `PlaceholderScreen`. This
is the second change to modify `invitations` (first was `add-teams-core`), and the third module to
need a "sent invitations" panel (`matches`, `teams`, now `tournaments`) — the trigger condition
`add-teams-core`'s own design.md (D3) set for extracting a shared component. See proposal.md for
the full contract and the explicit deferral of brackets/results/standings to
`add-tournament-brackets`.

## Goals / Non-Goals

**Goals:**
- Actually extract the shared invitations-panel component now that a third real caller exists,
  closing the loop `add-teams-core` opened.
- Keep `tournaments`' own CRUD screens structurally identical to `teams`' (same create/edit-by-
  optional-id form, same role/subscription gating, same cursor search) — no new patterns needed for
  the parts that are genuinely the same shape.

**Non-Goals:** bracket generation, match results, standings — all explicit Non-Goals in
proposal.md, deferred to `add-tournament-brackets`.

## Decisions

**D1 — Extract `SentInvitationsPanel` as a presentational component in `src/invitations/`, not a
route.** It takes `{ tipoObjetivo, objetivoId, tituloForm, textoVacio, mensajeError }` as props and
renders the list+form+cancel UI that `matches`' `SentInvitationsScreen` and `teams`'
`TeamInvitationsScreen` each currently duplicate. Each module keeps its own **route** component
(`SentInvitationsScreen`, `TeamInvitationsScreen`, `TournamentInvitationsScreen`) — thin wrappers
that read their own route params and render the shared panel — because each lives in a different
stack's param list and needs its own `useRoute<RouteProp<OwnStackParamList, ...>>()` typing; only
the actual list/form/cancel UI is shared, not the navigation plumbing.

**D2 — Accepting a `TORNEO` invitation adds a team-selector step inside
`InvitationsInboxScreen`, gated by `tipoObjetivo`, not a separate screen.** The selector needs the
user's own captained `ACTIVO` teams (`GET /teams/mine`, filtered to `relacion === 'CAPITAN'` and
`equipo.estado === 'ACTIVO'`) — a small inline dropdown/list shown only when accepting a `TORNEO`
invitation, dismissable without side effects. A separate screen would add a navigation round-trip
for what's a single extra choice before one action.

**D3 — `TournamentFormScreen` mirrors `TeamFormScreen` exactly (optional id decides create-vs-
edit, same Premium-gating source), plus two new fields (`fechaInicio` date picker, `cupoMaximoEquipos`
number input) using the same patterns already established by `bookings`/`matches` (date picker) and
`matches` (numeric cupo field with client-side >=N validation).**

**D4 — Retiring a team from a tournament is scoped by "does the current user captain one of the
inscribed teams", computed from `GET /tournaments/{id}`'s own `equipos` list plus the session's
`usuarioId`, not a second query to `teams`.** The tournament detail response already includes
`capitanId` per inscribed team (from `integrate-players-profiles`), so no cross-module query is
needed to decide whether to show "Retirar mi equipo" — same principle as `matches`'
`organizadorId === usuarioId` check.

**Manejo de estado:** TanStack Query for all server state, `apiFetch` unchanged. The
`SentInvitationsPanel` extraction (D1) reuses `invitations`' existing hooks
(`useSentInvitations`, `useSendInvitation`, `useCancelInvitation`) unchanged — no new query
shapes, purely a UI-layer refactor.

## Risks / Trade-offs

- [D1's refactor touches two already-shipped, already-tested screens (`matches`,
  `teams`) to extract the shared panel] → both keep their existing test files' assertions passing
  unchanged (same testIDs, same behavior) since the panel is a drop-in render, not a contract
  change; re-run their full suites as part of this change's verification, not just the new
  `tournaments` tests.
- [D2 puts a team-selection side-flow inside the generic inbox screen, coupling it slightly to
  `teams`' data shape (`GET /teams/mine`)] → accepted: `invitations` already couples to
  `matches`/`teams`/`tournaments` conceptually (it exists to serve them); this is a read-only query,
  not a new mutation surface, and mirrors the coupling `teams`' Premium-gating already accepted for
  `subscriptions`.
