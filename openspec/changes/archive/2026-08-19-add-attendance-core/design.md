## Context

`matches` already exposes `REALIZADO` in its `estado` union and `MatchDetailScreen` already has a
label for it (`ETIQUETA_ESTADO.REALIZADO = 'Realizado'`), forward-looking from when `matches` was
built. Attendance records are created entirely server-side once an `Encuentro` transitions to
`REALIZADO` — nothing here creates them, this change only reads/writes confirmations. See
proposal.md for the full contract.

State management: Zustand (session) + TanStack Query (server state), same as every other module.
HTTP integration point is the shared `apiFetch` in `src/shared/api/httpClient.ts`, reused unchanged.

## Goals / Non-Goals

**Goals:**
- One shared query per encuentro backs both "can I confirm my own attendance" and "what does the
  organizer's checklist look like" — no duplicate fetches.
- The organizer's own attendance is covered by the checklist, not a second separate confirm widget.
- The player-rating section on a public profile never blocks the rest of the profile from rendering.

**Non-Goals:**
- Real-time updates while the 24h window is open (no polling/WebSocket) — same criterion as every
  other module; the user sees changes next time they open the screen.
- Reminders or any UI nudging the user to confirm before the window closes — the backend has no
  notification listener for this yet (explicitly deferred in its own design.md), so there is
  nothing for the frontend to react to.

## Decisions

### D1 — One `useMatchAttendance(encuentroId)` query feeds both the self-confirm and the checklist
`GET /matches/{encuentroId}/attendance` returns every participant's record in one call. Rather than
a second endpoint or a derived client-side filter living in two places, `MatchDetailScreen` reads
this once: the current user's own row (`registros.find(r => r.usuarioId === usuarioId)`) drives
whether to show the self-confirm action; the full `registros` array drives the organizer's
checklist when `esOrganizador`. Both `useConfirmOwnAttendance`/`useConfirmOrganizerAttendance`
invalidate the same query key (`['matches', encuentroId, 'attendance']`) on success, so either path
updates both views without a manual refetch call.

### D2 — The organizer's checklist covers their own row too; no separate self-confirm widget for them
The backend's own organizer endpoint explicitly includes the organizer ("incluyéndose a sí mismo").
Showing a *second*, separate self-confirm button to the organizer for their own row would let them
call two different endpoints for the same record and invite a confusing 409 from whichever they
didn't use first. Decision: `esOrganizador` skips the self-confirm section entirely and relies on
the checklist (which includes their own `usuarioId` as just another row) — one affordance per user
role, not two overlapping ones.

### D3 — Checklist batches locally-selected rows into one request, not one request per row
Each row in the organizer's checklist gets two toggle buttons (`Asistió` / `No asistió`); tapping
one sets local component state, not an immediate network call — `POST .../organizer` accepts a list,
so the screen accumulates selections and sends them together via one "Guardar asistencia" button.
Rows already closed (`estadoFinal` not `null`) or already `confirmadoOrganizador !== null` render as
read-only, not toggleable. Alternative considered: submit each row's toggle immediately (N requests)
— rejected, since the backend's own contract is explicitly a batch endpoint built for exactly this
UI shape, and a submit-as-you-go pattern would need N loading/error states instead of one.

### D4 — Player rating is its own query, rendered as its own section, never blocking the profile
`useAttendanceRating(usuarioId)` is a plain `useQuery` (`GET /attendance/players/{usuarioId}`,
never 404 per contract, so no 404-as-data handling needed unlike `useTeam`/`useTournament`/etc.).
`PlayerProfileScreen` renders it as an independent section with its own loading/error state,
appended after the existing profile fields — a network failure here shows a small inline retry in
that section only, the rest of the profile (name, city, level, age) still renders from its own
already-successful query.

## Risks / Trade-offs

- **[Trade-off] No visual distinction beyond text between `NO_ASISTIO` and
  `DISCREPANCIA_NO_CONFIRMADO`** → accepted: both are just labeled text values from
  `ETIQUETA_ESTADO_ASISTENCIA`, consistent with how every other status label in this app is
  rendered (no color-coding system exists yet anywhere in the app to hook into).
- **[Risk] The organizer's checklist silently drops toggles for rows that come back in
  `conflictos`** → mitigated: those rows show an inline "no se pudo confirmar" note per participant
  (per the spec's "Reenvío parcial reporta conflictos" scenario), not a single toast that could be
  missed.
