## Context

`src/subscriptions/index.ts` doesn't exist yet. Smallest capability so far — two screens, no
pagination, no mutations beyond two simple ADMIN actions. See proposal.md for the full contract and
Non-Goals (self-service activation, player search, auto session-refresh on role change — all
backend limitations or already-solved by the existing refresh cycle, not frontend gaps).

## Goals / Non-Goals

**Goals:**
- Reuse the role-branching pattern already established by `courts` (`CourtsHomeScreen` reading
  `sessionStore.sesion?.rol`) for the ADMIN-only entry point, rather than inventing a new gating
  mechanism.

**Non-Goals:** self-service activation, admin user search by name, forcing a session refresh after
a role change — all explicit Non-Goals in proposal.md.

## Decisions

**D1 — Both screens nest into `players/ProfileStack`, no new tab.** "Mi plan" is personal account
info (same category as the profile itself); the admin panel is reached from the same screen
(`MyProfileScreen`) via a role-conditional button, mirroring exactly how `courts`' owner panel and
`invitations`' inbox both attach to an existing tab instead of claiming a new one. `ADMIN` is a rare
role with no dedicated persona-specific tab anywhere else in the app either.

**D2 — The admin panel is a single screen with a lookup step, not two screens (search then
detail).** Given `usuarioId` is typed in directly (D3-equivalent of `invitations`: no player search
endpoint exists), there's no intermediate results list to page through — type an id, see the
status, act on it. Splitting into a "find user" screen and a separate "manage" screen would add a
navigation hop for no benefit when the lookup is already a single direct id fetch.

**D3 — `useSubscriptionStatus(usuarioId)` is reused for both "Mi plan" (with the caller's own id
implicit via `/me`) and the admin panel's lookup (explicit id via `/{usuarioId}`), as two thin
wrapper hooks over one shared query shape.** `useMySubscription()` calls `GET /subscriptions/me`;
`useSubscriptionByUserId(usuarioId)` calls `GET /subscriptions/{usuarioId}` — different endpoints,
same `SubscriptionResponse` shape and same rendering needs, so the actual query/mutation logic
(activate/revoke) is written once and parameterized by which endpoint fetched the data, not
duplicated per screen.

**Manejo de estado:** TanStack Query for all server state, `apiFetch` unchanged (same `{error}`
error shape as most of the API — `subscriptions` does NOT use `invitations`' `{codigo, mensaje}`
shape, confirmed in its own design.md, so error messages here are distinguished by matching against
the `error` string, not `ApiError.codigo`).

## Risks / Trade-offs

- [D2's single-screen lookup means the admin has to already know a `usuarioId` — same limitation as
  `invitations`' convocatoria form] → accepted for the same reason: no search endpoint exists;
  documented as a backend limitation in proposal.md, not a frontend design gap.
- [After an ADMIN activates a user's Premium, that user's own app doesn't reflect the new role
  until their access token refreshes] → explicitly the backend's own accepted trade-off (its
  design.md's JWT risk note); nothing for the frontend to compensate for beyond what the existing
  401-triggered refresh cycle already does.
