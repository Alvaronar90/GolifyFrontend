## Context

`src/invitations/index.ts` doesn't exist yet (first change to create this module). Reuses every
structural pattern already established: cursor pagination (`useInfiniteQuery`), a non-paginated
"sent" list (like `useMyCourts`), and nesting a new screen into an *existing* tab's stack rather
than creating a dedicated tab (matching the IA decision already made for `players`' profile and
`bookings`' payment screens — invitations has no tab of its own per the agreed IA). See proposal.md
for the full contract and the two explicit Non-Goals (EQUIPO/TORNEO, player search by name).

## Goals / Non-Goals

**Goals:**
- Build the inbox screen generically enough that `teams`/`tournaments` can reuse it verbatim later
  when they add their own `tipoObjetivo` — the only type-specific piece should be the "convocar"
  entry point (which lives on the target's own detail screen, not in `invitations` itself).

**Non-Goals:**
- EQUIPO/TORNEO invitation types, player search by name — both explicit Non-Goals in proposal.md.

## Decisions

**D1 — The inbox (`InvitationsInboxScreen`) renders objetivo generically (`tipoObjetivo` +
`objetivoId`), with no ENCUENTRO-specific UI beyond an "Ir al encuentro" link.** Even though this
change only ever receives `ENCUENTRO` invitations today, hardcoding ENCUENTRO-specific rendering
into the inbox would mean `teams`/`tournaments` have to modify this screen later instead of just
adding a case. A small `switch (tipoObjetivo)` that currently has one case (`ENCUENTRO` → link to
`MatchDetail`) keeps the door open without speculative complexity for cases that don't exist yet.

**D2 — Nested into existing stacks, not a new tab.** `InvitationsInboxScreen` lives in
`players/ProfileStack` (reached via a button on `MyProfileScreen`); `SentInvitationsScreen` lives in
`matches/MatchesStack` (reached via a button on `MatchDetailScreen`, since it's scoped to one
specific encuentro). Both mirror the cross-module screen-in-another-tab's-stack pattern already
used (`courts`→`players`, `bookings`→`matches`) — `invitations` doesn't need its own tab, and
`teams`/`tournaments` will add their own "convocar" entry points on their own detail screens the
same way, not by extending `invitations`' navigation.

**D3 — `receptorId` is a plain text field for a UUID, with inline format validation, not a
picker.** Per proposal.md's Non-Goal, no player-search endpoint exists. A raw UUID field is the
honest reflection of what the backend contract supports today — validating it looks like a UUID
client-side (regex) at least catches typos before a wasted round-trip, without pretending to be a
picker it can't be.

**D4 — Accept/reject/cancel invalidate both the inbox query and (when known) the target's own
query.** `useAcceptInvitation`/`useRejectInvitation` invalidate `['invitations', 'inbox']`;
`SentInvitationsScreen`'s cancel also invalidates `['matches', encuentroId]` (accepting adds a
participant the match detail should reflect if revisited) — same cross-module invalidation pattern
`matches`' `useCancelMatch` already established for `bookings`.

**Manejo de estado:** TanStack Query for all server state, `apiFetch` unchanged (no new client
capability needed — same JSON contract as every module except `players`/`bookings`).

## Risks / Trade-offs

- [D3's raw UUID field is poor UX — a real person doesn't know another user's id] → accepted and
  documented in proposal.md as a backend limitation, not silently worked around; revisit once/if the
  backend adds player search.
- [D1's generic-by-`tipoObjetivo` inbox is speculative for cases that don't exist yet] → kept
  minimal (one switch, one case) specifically to avoid over-engineering while still not painting
  `teams`/`tournaments` into a corner; if the pattern turns out wrong once those changes land, it's
  one switch statement to revise, not a rearchitecture.
