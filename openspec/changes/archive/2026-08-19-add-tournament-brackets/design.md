## Context

`tournaments` ya existe (`add-tournaments-core`): creación, búsqueda, detalle, mis torneos,
cancelación, retiro de equipo, todos con `EstadoTorneo` ya incluyendo `EN_CURSO`/`FINALIZADO` en el
tipo (`src/tournaments/api/types.ts`) y "cancelar" ya aceptando `EN_CURSO` como estado de origen —
ambos escritos de forma adelantada al proponer `add-tournaments-core`, así que este change no
necesita modificar esos dos puntos. Lo que falta es todo lo que produce y consume el estado
`EN_CURSO`: iniciar, ver el cuadro, cargar resultados, ver la tabla. Ver proposal.md para el
contrato de API completo.

Estado: Zustand (sesión) + TanStack Query (servidor), mismo patrón que el resto de la app. El punto
de integración HTTP es el `apiFetch` compartido de `src/shared/api/httpClient.ts`, reutilizado sin
cambios (mismo manejo de refresh-on-401 y `ApiError`).

## Goals / Non-Goals

**Goals:**
- Cuadro/calendario legible en una pantalla angosta de celular, sin depender de scroll horizontal.
- Un único formulario de resultado que sirve a ambos formatos, con la regla de empate condicional
  aplicada en cliente antes de llamar al backend.
- Reflejar el árbol completo (incluidos los "por definir") en la primera carga, sin necesitar que el
  usuario refresque manualmente al ir avanzando.

**Non-Goals:**
- Diagrama de cuadro con líneas de conexión (SVG/gráfico) entre partidos — fuera de alcance de esta
  versión, ver D1.
- Actualización en tiempo real (WebSocket/polling) del cuadro mientras el organizador carga
  resultados — el organizador es el único que escribe, y ve su propio cambio reflejado por la
  invalidación de query estándar tras su propia mutación; otros usuarios lo ven en su próxima visita
  a la pantalla (mismo criterio que el resto de la app, ninguna otra pantalla usa tiempo real).
- Edición o corrección de un resultado ya cargado (el backend no lo expone — `JUGADO`/`BYE` es un
  estado terminal para ese partido).

## Decisions

### D1 — Cuadro de eliminación como secciones por ronda, no un diagrama gráfico
`GET /tournaments/{id}/matches` ya viene ordenado por `ronda`/`posicion`. En vez de construir un
bracket visual con líneas conectando partidos (complejo de hacer legible en un ancho de pantalla de
celular sin scroll horizontal, y fuera de lo que React Native Paper ofrece de fábrica), se agrupan
los partidos por `ronda` con `Object.groupBy`-equivalente manual y se renderizan como secciones
verticales encabezadas ("Ronda 1", "Ronda 2"...), cada una con sus `Card` de partido en lista. El
ganador de una ronda ya aparece por nombre en el partido de la ronda siguiente (el backend ya
resuelve `equipoANombre`/`equipoBNombre` con `null` como "por definir"), así que la progresión se
entiende leyendo hacia abajo sin necesitar líneas gráficas. Alternativa descartada: librería de
gráficos de terceros para el bracket — peso extra y complejidad de mantenimiento no justificados para
el volumen de partidos de un torneo recreativo (Non-Goal del propio backend).

### D2 — Un solo `useQuery` sin paginar para los partidos, invalidado tras cada mutación propia
`useTournamentMatches(id)` — `useQuery` simple, key `['tournaments', id, 'matches']`, sin polling
(ver Non-Goals). `useStartTournament(id)` invalida `['tournaments', id]` (el detalle, para reflejar
`EN_CURSO`) y `['tournaments', id, 'matches']` (para pasar de vacío al cuadro recién generado).
`useRegisterMatchResult(id)` invalida esas mismas dos keys más `['tournaments', id, 'standings']`
(si el torneo es `TODOS_CONTRA_TODOS`) — el organizador vuelve al cuadro tras cargar un resultado y
espera ver el avance reflejado de inmediato.

### D3 — Formulario de resultado único, regla de empate aplicada en cliente vía `torneo.formato`
`MatchResultFormScreen` recibe `tournamentId` y `partidoId` por route param; usa `useTournament`
(ya existente) para leer `formato` del torneo dueño y decidir la validación: si `formato ===
'ELIMINACION_SIMPLE'` y los goles ingresados empatan, el campo "equipo ganador" se vuelve
obligatorio en cliente antes de habilitar "Guardar" — mismo criterio que otros formularios de la app
que bloquean el envío en cliente antes de tocar el backend (`TournamentFormScreen`, `TeamFormScreen`).
Evita necesitar dos pantallas o dos componentes de formulario para una diferencia que es solo una
regla de validación, igual razonamiento que el propio backend usó para no separar el endpoint (D4 de
su propio design.md).

### D4 — "Iniciar torneo" es una acción inline en `TournamentDetailScreen`, no una pantalla nueva
Mismo patrón ya establecido por "Cancelar torneo" en ese mismo screen: botón + confirmación inline
antes de llamar al backend, sin navegar a otra pantalla. `TournamentBracketScreen`,
`MatchResultFormScreen` y `TournamentStandingsScreen` sí son pantallas nuevas (nested en
`TournamentsStack` existente) porque muestran una lista/formulario propios, no una simple
confirmación de una sola acción.

## Risks / Trade-offs

- **[Riesgo] Sin diagrama de líneas, un cuadro de más de 3-4 rondas puede sentirse largo de scrollear
  verticalmente** → aceptado: el contexto es recreativo/amateur (torneos pequeños, no un cuadro de
  64 equipos), y el propio backend ya no pagina `GET /matches` asumiendo ese mismo volumen chico.
- **[Trade-off] Sin tiempo real, un espectador (no organizador) puede ver el cuadro desactualizado
  hasta refrescar** → aceptado, consistente con el resto de la app (ninguna pantalla existente usa
  WebSocket/polling salvo el conteo regresivo de pago de `bookings`, que es un caso distinto: tiempo
  que transcurre solo, no un cambio que otro usuario provoca).
