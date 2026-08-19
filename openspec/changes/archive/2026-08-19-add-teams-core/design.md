## Context

`src/teams/index.ts` doesn't exist yet; the "Equipos" tab renders a `PlaceholderScreen`. Reuses
every structural pattern established so far: cursor pagination (`useCourtsSearch`), a non-paginated
"mine" query (`useMyCourts`/`useMyMatches`), a shared create/edit form parameterized by an optional
id (`CourtFormScreen`), a role/subscription-gated action button (`CourtsHomeScreen`'s role branch,
`add-subscriptions-core`'s ADMIN-gated button), an inline confirmation for a destructive action
(`BookingDetailScreen`'s cancel), and — new this change — **modifying** an already-archived
capability (`invitations`) rather than only adding a new one, per its own D1 (built generic-by-
`tipoObjetivo` specifically so this would be a small addition, not a rewrite).

## Goals / Non-Goals

**Goals:**
- Confirm D1 of `add-invitations-core` actually pays off: adding `EQUIPO` to the inbox switch and a
  new sent-invitations screen should be additive, not require touching the inbox's core rendering
  logic.

**Non-Goals:** captain transfer, any UI for `visible_en_busqueda` — both explicit Non-Goals in
proposal.md (the latter has no "Frontend debe" note in the backend spec).

## Decisions

**D1 — Premium gating checks `useMySubscription()` (from `subscriptions`) to hide the "crear
equipo" button, with the backend's own `403` kept as the real guard.** Same two-layer pattern
already used everywhere a client-side check exists (role checks, cupo checks): the UI hint saves a
wasted round-trip for the common case, the server response is what's actually trusted. This is the
first cross-module read where one *screen* consumes another module's hook directly
(`teams`→`subscriptions`), as opposed to only invalidating another module's cache
(`matches`→`bookings`) — a natural extension of the dependency chain the roadmap reorder already
established (`subscriptions` before `teams` specifically so this could happen).

**D2 — `TeamFormScreen` mirrors `CourtFormScreen`'s shared-form-by-optional-id shape exactly**
(`teamId?` route param: absent = create, present = edit), including reusing the same city/department
catalog component pattern from `courts` (`CIUDADES_DISPONIBLES`) rather than a second copy — teams
and courts both use the same structured ciudad/departamento fields per their contracts.

**D3 — `TeamInvitationsScreen` is a new, separate component from `matches`' `SentInvitationsScreen`,
not a shared generic one.** They're structurally identical (list sent invitations for one objetivo,
form to send more, cancel pending ones) but parameterizing a single component across two modules
with different route param shapes and different "no vigente" messaging (encuentro vs. equipo) would
add an abstraction layer for two call sites — consistent with the project's existing bias against
speculative reuse. If a third target (`tournaments`' `TORNEO`) needs the exact same shape later,
that's the point to actually extract a shared component, not before.

**D4 — Roster actions (leave/expel) invalidate `['teams', id]` only, no optimistic membership
removal.** Same rationale as every other list-affecting mutation in the app (`courts`' activate/
deactivate, `matches`' join/leave): the server is the single source of truth for membership state,
and a wrong optimistic removal is worse than a brief loading state.

**Manejo de estado:** TanStack Query for all server state, `apiFetch` unchanged (same `{error}`
shape as most of the API — `teams` doesn't introduce a new error format).

## Risks / Trade-offs

- [D1 reads `subscriptions`' hook directly from a `teams` screen, deepening the cross-module
  dependency chain (`teams` now depends on both `players`-via-`invitations` and `subscriptions`)] →
  accepted: this mirrors the actual backend dependency (`teams`' own risk notes already treat the
  Premium gate as a first-class coupling to be revisited when subscriptions matures past "manual
  ADMIN activation"); the frontend coupling is strictly read-only (`GET /subscriptions/me`), no
  mutation crosses the boundary.
- [D3 accepts near-duplicate code between `TeamInvitationsScreen` and `matches`'
  `SentInvitationsScreen`] → explicit trade-off favoring "wait for a third case" over premature
  abstraction; flagged for revisiting once `tournaments` needs the same shape a third time.
