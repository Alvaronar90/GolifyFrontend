## Context

Ver `proposal.md - Why` y `- Contrato de Backend consumido`. Estado actual relevante:
- `MatchesStack.MatchesHome` apunta directo a `MatchesSearchScreen` para cualquier rol — no hay
  bifurcación por rol como sí tiene `teams` (`TeamsHomeScreen`) desde `equipos-invitacion-escudo`.
- `SentInvitationsPanel` (compartido por matches/teams/tournaments) asume un único modo de envío
  (`receptorId`) y una respuesta `Invitation` — no tiene noción de envío por lote.
- `MyMatchesScreen` no tiene filtro ni columnas de nivel/estado; solo título + rol.

## Goals / Non-Goals

**Goals:**
- Reusar exactamente los patrones ya establecidos: `SegmentedButtons` para enums, `CampoFecha` para
  fecha/hora, bifurcación por rol vía un componente `XHomeScreen` fino (mismo patrón que
  `TeamsHomeScreen`), extensión de un componente compartido con una prop opcional en vez de
  duplicarlo.
- El envío a un equipo completo se agrega como una alternativa **dentro** de `SentInvitationsPanel`
  (activada por una prop nueva), no como una pantalla ni un componente paralelo — para que
  `matches` gane la opción sin que `teams`/`tournaments` (que no la necesitan) cambien de
  comportamiento.

**Non-Goals:**
- No se implementa ningún buscador de jugadores por nombre — el backend no lo expone para
  invitaciones individuales, mismo criterio ya documentado en `SentInvitationsPanel`.
- No se implementa el indicador visual "este encuentro te queda" (resaltado por edad/ubicación) —
  el backend ya expone `rangoEdad`/`genero`/`municipioId` para esto, pero el CU no fija un diseño
  visual concreto y no hay precedente de este tipo de resaltado condicional en el repo; se deja
  como mejora de UI futura, no bloqueante para cerrar este change.

## Decisions

**1. `MatchesHomeScreen` nueva, mismo patrón que `TeamsHomeScreen`.**
`JUGADOR_BASICO` → `MyMatchesScreen` directo; cualquier otro rol → `MatchesSearchScreen`. Evita
repetir en `MatchesSearchScreen` un chequeo de rol para "esta pantalla no debería estar aquí" —
la tab completa cambia de pantalla, igual que ya hace `teams`.

**2. `MyMatchesScreen` gana un filtro de fecha aplicado en cliente, no un parámetro nuevo de
`GET /matches/mine`.**
El backend no agrega paginación ni filtros a `mine` en este change (sigue siendo la lista completa
sin paginar) — filtrar en cliente sobre la respuesta ya traída es coherente con "sin paginar" y
evita pedirle al backend un cambio de contrato no incluido en su change ya archivado.

**3. Rango de edad Personalizado usa dos `AppTextField` numéricos (edad mínima/máxima), mismo
patrón que "integrantes mínimo/máximo" de `admin-panel-resumenes-filtros` — sin slider.**
Consistencia con la decisión ya tomada ahí; no hay precedente de slider en el repo.

**4. `SentInvitationsPanel` gana una prop opcional `permiteEquipo?: boolean`.**
Cuando es `true` (solo lo pasa `SentInvitationsScreen` de `matches`), el panel agrega una segunda
sección de formulario ("o invitar a un equipo completo") con su propio campo de `equipoId` y un
hook nuevo (`useSendTeamInvitation`) que llama al mismo endpoint `POST /invitations` con `equipoId`
en vez de `receptorId`, mostrando el resultado de lote (creadas/omitidas) en vez de una fila nueva
en la lista de invitaciones individuales — la lista de invitaciones ya enviadas (`GET
/invitations/sent`) sigue mostrando cada invitación creada por el lote como una fila normal, ya que
son invitaciones `ENCUENTRO` indistinguibles de las individuales (mismo criterio que el backend:
"cada fila creada es una invitación normal e indistinguible de una individual"). Alternativa
descartada: una pantalla separada para el envío por equipo — hubiese duplicado la lista de
invitaciones ya enviadas sin necesidad.

**5. Nivel: reemplazo directo de las tres etiquetas, sin período de coexistencia.**
El backend ya migró los datos existentes (migración `V24`, mapeo 1 a 1) — no hay encuentros con el
vocabulario viejo que este cliente pueda encontrarse en producción real, así que no hace falta
tolerar ambos vocabularios a la vez.

## Risks / Trade-offs

- **[Riesgo] `SentInvitationsPanel` crece en responsabilidades (dos modos de envío en un mismo
  componente).** → Aceptado: la alternativa (dos componentes casi idénticos, uno con equipo y otro
  sin) duplicaría toda la lista/estados de carga-error-vacío ya existentes; una prop booleana que
  activa una sección adicional del formulario es el cambio de menor superficie.
- **[Riesgo] El botón "Unirse" ocultado en un encuentro `CERRADA` depende de que el cliente lea
  correctamente `tipoInvitacion` de la respuesta — si el backend cambiara ese campo sin avisar, la
  UI mostraría un botón que el backend rechazaría con 403.** → Mitigado: el `409`/`403` ya
  documentado en "Detalle de encuentro" sigue como red de seguridad (refresca y muestra mensaje),
  esto es solo una mejora de UX, no la única defensa.
