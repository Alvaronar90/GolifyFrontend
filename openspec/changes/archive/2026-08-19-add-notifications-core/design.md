## Context

Twelve backend domain events across eight capabilities feed `notifications`, but from this repo's
side that's invisible: the frontend only ever sees the four REST endpoints in proposal.md. See
proposal.md for motivation; this covers how the bell icon, inbox, deep-links, and device
registration fit into the existing app shell.

State management: Zustand (session) + TanStack Query (server state), same as every other module.
HTTP integration point is the shared `apiFetch` in `src/shared/api/httpClient.ts`, reused unchanged.

## Goals / Non-Goals

**Goals:**
- Bell icon with an unread indicator, reachable from anywhere in the app (header, not a tab).
- Deep-link from a notification to the screen a user actually wants, for every `tipo` that has one.
- Device registration that never blocks or errors visibly when push isn't available yet.

**Non-Goals:**
- Real push delivery — no `expo-notifications` permission UI, no EAS project wiring beyond a
  best-effort token fetch (see D2). This repo has no EAS project id configured
  (`app.json` has no `extra.eas.projectId`), and setting one up is out of scope for this change.
- "Mark all as read" — the backend doesn't expose a bulk endpoint.
- Real-time delivery while the app is open (no WebSocket/polling for new notifications) — same
  criterion as every other module; the user sees new ones next time they open the bell.

## Decisions

### D1 — Deep-link mapping is a static table keyed by `tipo`, not a generic router
`referenciaId`'s meaning depends entirely on `tipo` (an invitation id, a match id, a team id, a
tournament id, or a booking id, depending on which of the 12 types fired). Rather than inventing a
generic "resolve any id to any screen" mechanism, `useNotificationTarget(tipo, referenciaId)`
returns a discriminated `{ tab, screen, params } | null` from a plain switch, one case per `tipo`:

| `tipo` | Target |
|---|---|
| `INVITACION_RECIBIDA` | `Perfil` → `InvitationsInbox` (no per-item detail exists; opens the inbox) |
| `INVITACION_ACEPTADA` / `INVITACION_RECHAZADA` | same — no per-item detail exists for the sender either |
| `ENCUENTRO_CANCELADO` | `Partidos` → `MatchDetail` with `matchId: referenciaId` |
| `EQUIPO_DISUELTO` | no navigation — a disbanded team has no detail screen worth opening |
| `TORNEO_CANCELADO` | `Torneos` → `TournamentDetail` with `tournamentId: referenciaId` |
| `SUSCRIPCION_ACTIVADA` / `SUSCRIPCION_VENCIDA` | no navigation — points to the user's own "Mi plan", already one tap away from Perfil |
| `RESERVA_CANCELADA` / `RESERVA_DESPLAZADA` | `Canchas` → `BookingDetail` with `bookingId: referenciaId` |
| `COMPROBANTE_CONFIRMADO` / `COMPROBANTE_RECHAZADO` | `Canchas` → `BookingDetail` with `bookingId: referenciaId` (proposal.md's backend contract note: `referenciaId` for these two types is the *reserva*, not the comprobante — no comprobante-detail screen exists) |

A `null` target still marks the notification as read (per spec's third scenario) — the switch
returning `null` is not an error state, it's simply "no screen for this one".

### D2 — Device token: `expo-notifications`, best-effort, no permission-prompt UI of its own
Adds `expo-notifications` as a dependency. `registrarDispositivo()` (called from `useLogin`'s
`onSuccess` and from `sessionStore.hidratar()` when hydration resolves an existing session) does,
in order: check current permission status (`getPermissionsAsync`) — if not granted, request it
(`requestPermissionsAsync`); if still not granted, or `getExpoPushTokenAsync()` throws (expected in
this repo today, since there's no `extra.eas.projectId` in `app.json`), catch and return silently.
No custom "please enable notifications" screen or rationale dialog — this is deliberately invisible
plumbing for now, not a feature being surfaced to the user, since push doesn't deliver yet either.
When a real EAS project is linked later, this same code starts succeeding with zero changes — that
was the whole point per the backend's own proposal.md note ("conectar FCM/APNs después no debe
requerir un segundo cambio de contrato").

The registered token (if any) is kept in `sessionStore` (not persisted to SecureStore — it's
re-derived every app start from scratch, and holding a stale token across app updates that might
change token format is not a state worth persisting) so `useLogout` knows whether to call
`DELETE /notifications/devices/{token}`. If no token was ever obtained, logout skips the DELETE
call entirely (not an error — the common case in this environment today).

### D3 — Unread count: derived from the inbox's own first page, not a separate endpoint
The backend exposes no `GET /notifications/unread-count`. The bell badge reuses
`useNotificationsInbox()`'s already-fetched first page (`leida=false`, small `limit`) via a second,
lightweight `useQuery` keyed `['notifications', 'unread-count']` that just asks for `leida=false`
with `limit=1` and reads `items.length > 0` — cheap enough to run on every screen that renders the
header (`staleTime` matches the rest of the app's defaults, refetched on focus). Avoids a bespoke
polling mechanism the backend doesn't support (see Non-Goals: no real-time delivery).

## Risks / Trade-offs

- **[Risk] `expo-notifications` adds a native dependency without ever exercising its main feature
  in this environment** → accepted: the cost is one npm package and a few lines of best-effort code
  that no-ops safely; the alternative (skip device registration entirely until EAS exists) would
  mean a second contract-touching change later, which proposal.md's cited backend rationale
  explicitly wants to avoid.
- **[Trade-off] The deep-link table (D1) needs updating whenever a new notification `tipo` is added
  on the backend** → accepted, same shape as every other per-type switch already in this codebase
  (e.g. `InvitationsInboxScreen`'s `tipoObjetivo` switch); a new `tipo` with no case added here
  degrades to "notification not navigable" instead of crashing, since the switch has a default
  `null` fallthrough.
