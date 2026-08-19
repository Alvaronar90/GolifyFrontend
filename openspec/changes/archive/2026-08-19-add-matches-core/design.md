## Context

`src/matches/index.ts` is an empty stub; the "Encuentros" tab renders a `PlaceholderScreen`. This
change reuses every structural pattern already established: a nested native stack under a tab
(`CourtsStack`, `ProfileStack`), cursor pagination via `useInfiniteQuery` (`useCourtsSearch`,
`useMyBookings`), a non-paginated "mine" query (`useMyCourts`), the 404-as-data hook shape
(`useCourt`, `useBooking`), and loosely-typed cross-tab navigation
(`useNavigation<NavigationProp<ParamListBase>>()`, used by `courts` → `players` and now `bookings` →
`matches`). See proposal.md for the full API contract and the two explicit Non-Goals (no
`attendance` action on `REALIZADO`, no reacting to domain events).

## Goals / Non-Goals

**Goals:**
- Reuse existing patterns rather than inventing new ones — this capability is structurally close to
  `bookings` (create/detail/mine/cancel, cursor search) and should read as a natural continuation.
- Keep the "with a booking" and "without a booking" creation paths as one screen, one form — not two
  screens that duplicate the title/nivel/cupo fields.

**Non-Goals:**
- Attendance confirmation for `REALIZADO` matches, reacting to `EncuentroCancelado`/subscription
  domain events — both explicit Non-Goals in proposal.md.
- Inviting specific players to a match — that's `invitations` (2nd wave), not this change.

## Decisions

**D1 — `MatchCreateScreen` takes an optional `reservaId` route param; presence of the param decides
the mode, not a UI toggle.** Navigated from `MatchesSearchScreen`'s "Crear encuentro" button
(no param → free-form date/time fields shown) or from `bookings`' `BookingDetailScreen`'s "Crear
encuentro con esta reserva" button (`reservaId` param → date/time fields hidden, cancha/horario
shown as inherited read-only text). Avoids a stateful "con reserva / sin reserva" switch inside one
screen for what is, structurally, two different entry points into the same form.

**D2 — `useMyMatches()` is a plain `useQuery`, not `useInfiniteQuery`.** Unlike `GET /matches` (the
search), `GET /matches/mine` has no `cursor`/`limit` in its contract (confirmed in the backend's own
`add-matches-core` design.md) — same shape as `courts`' `GET /courts/mine` (`useMyCourts`), not
`bookings`' `GET /bookings/mine`. Mirroring the wrong pagination pattern here would add complexity
the actual endpoint doesn't support.

**D3 — Cancelling a match with `cancelarReserva: true` invalidates the `bookings` module's query
cache directly (`['bookings', reservaId]`), not via an event/pubsub layer.** The two modules already
share one `QueryClient` (app-wide, via `queryClient.ts`); reaching across module boundaries with
`queryClient.invalidateQueries` is the same mechanism `players`' photo upload already uses within
its own module, just applied across two modules here. An event bus would be over-engineering for a
single, well-known cross-module invalidation with no other subscribers today.

**D4 — Join/leave 409s refetch the match detail; no optimistic participant-list update.** Same
rationale as `courts`' D5 (activate/deactivate): the authoritative cupo count comes from the server,
and a match's cupo is exactly the kind of value where an optimistic update could show a wrong number
under the concurrent-join race the backend explicitly guards against (its own design.md's pessimistic
lock scenario) — better to show a brief loading state and the server's real answer.

**D5 — Lifecycle state (`ABIERTO`/`CANCELADO`/`REALIZADO`/`SUSPENDIDO`) gates actions via a single
derived `puedeOperar = estado === 'ABIERTO'` computed from the query's own data, not a separate
"is this match still valid" check.** All four 409 scenarios in the spec (cupo lleno, ya participa,
no está `ABIERTO`, ya inició) resolve to "refetch and show the real state" — no client-side attempt
to predict which of these applies before calling the backend, consistent with `courts`/`bookings`'
existing bias toward the server as the single source of truth for state transitions.

**Manejo de estado:** TanStack Query for all server state, same `apiFetch` integration point as
every other module, no client extensions needed (no file uploads, no custom headers unlike
`bookings`' `Idempotency-Key`).

## Risks / Trade-offs

- [D1's two entry points mean `MatchCreateScreen` has two visually different layouts depending on
  how it was reached] → acceptable: the two flows are genuinely different (inherited vs. manual
  schedule) and conflating them into one always-visible form would show irrelevant fields in both
  cases.
- [D3 couples `matches` to knowing about `bookings`' query key shape (`['bookings', reservaId]`)] →
  a narrow, one-directional coupling (matches invalidates bookings' cache, never the reverse) that
  mirrors the real domain dependency already documented in bookings' own spec (a match can depend on
  a booking, never the other way around).
