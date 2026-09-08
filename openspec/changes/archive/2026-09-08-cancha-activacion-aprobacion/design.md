## Context

`src/courts/` ya tiene el patrón completo a replicar: `api/types.ts`/`api/courtsApi.ts` (DTOs +
funciones planas sobre `apiFetch`), `hooks/` (un hook `useQuery`/`useMutation` por operación), y las
pantallas ya usan `AppCard`/`AppButton`/`LoadingState`/`ErrorState`/`AppModal` de
`src/shared/components/`. `CourtOwnerApplicationsAdminScreen` (change `add-court-owner-approval`) es
el precedente más cercano al nuevo flujo de solicitud/aprobación, aplicado ahí a personas
(dueños) y acá a canchas individuales.

Ver proposal.md — Why y "Contrato de Backend consumido" para la motivación de negocio y el contrato
exacto.

## Goals / Non-Goals

**Goals:**
- El dueño nunca activa una cancha directamente; siempre pasa por solicitud + aprobación de `ADMIN`.
- El flujo automático de estado se refleja sin recargar manualmente (invalidación de queries).
- El horario de atención es un editor simple, sin sobre-diseñar listas dinámicas de rangos por día.

**Non-Goals:**
- Validar el horario de atención contra la disponibilidad de reservas — el backend tampoco lo hace
  todavía (Non-Goal explícito también ahí).
- Múltiples rangos horarios por día en el editor — el backend acepta la lista completa, pero el
  editor de este change cubre un rango por día (caso de negocio real, YAGNI para el resto).
- Paginación por cursor en las dos pantallas de administración nuevas — mismo criterio que
  `CourtOwnerApplicationsAdminScreen` (volumen bajo esperado).

## Decisions

### D1 — `AccionActivacion`: subcomponente propio dentro de `MyCourtsScreen`, no una pantalla aparte
Cada cancha `INACTIVA` en el panel del dueño necesita su propio estado de solicitud (`useQuery` por
`canchaId`), no uno compartido — un subcomponente `AccionActivacion({ canchaId })` dentro del mismo
archivo (mismo patrón que `CourtListItem` ya usa `useUpdateCourtStatus` por ítem) evita levantar
estado al padre o duplicar lógica entre ítems de la lista.

### D2 — Editor de horario de atención: estado local `useState`, no `react-hook-form`
`CourtFormScreen` ya usa RHF para los campos escalares y `Controller`s invisibles para
`departamentoId`/`municipioId` (integrados con `UbicacionSelect`, que tampoco es un `Controller`
nativo). El horario de atención es una estructura de 7 entradas opcionales, más natural como
`useState<HorarioSemanal>` que como un `field array` de RHF — se valida a mano en `onSubmit` (mismo
lugar donde ya se valida `departamentoId`/`municipioId`) y bloquea el envío si algún rango activo es
inválido, mostrando el mismo tipo de `HelperText` que los demás errores del formulario.

### D3 — Mensaje "pendiente de activación" vía `AppModal`, no navegación inmediata
Antes, guardar (registrar o editar) siempre hacía `navigation.goBack()`. Ahora, solo **editar** hace
`goBack()` inmediato; **registrar** muestra `AppModal` con el mensaje y el `goBack()` ocurre al
cerrar el modal — mismo componente ya usado para el modal de bienvenida de
`integrate-registration-player-onboarding`, sin crear un componente de mensaje nuevo.

### D4 — Dos pantallas de administración nuevas, mismo patrón que `CourtOwnerApplicationsAdminScreen`
`CourtActivationRequestsAdminScreen` es un calco directo de `CourtOwnerApplicationsAdminScreen`
(lista + aprobar/rechazar), aplicado a `ActivationRequestListItem` en vez de
`OwnerApplicationListItem`. `CourtsAdminSearchScreen` es nueva (no había precedente de búsqueda
admin en este repo): campo de texto + lista, con el mismo botón de activar/desactivar directo que
`MyCourtsScreen` usaba para el dueño antes de este change — el `ADMIN` sí puede seguir cambiando el
estado sin pasar por la solicitud (decisión 2 del `design.md` del backend).

### D5 — Dos botones ADMIN nuevos, mismo lugar condicional que los ya existentes
`MyProfileScreen.tsx` ya tiene el patrón `{rol === 'ADMIN' ? <AppButton ...> : null}` repetido para
suscripciones y solicitudes de dueño — se agregan dos more con el mismo criterio
(`perfil-admin-solicitudes-activacion`, `perfil-admin-buscar-canchas`).

## Risks / Trade-offs

- **[Riesgo] Un dueño con la UI vieja en caché podría intentar `PATCH .../estado` con `ACTIVA` y
  recibir `409` sin explicación.** → Mitigado por el propio cambio: el botón directo ya no existe en
  la UI nueva, y el paso 3 del `Migration Plan` del backend ya asume este reemplazo coordinado.
- **[Trade-off] El editor de horario no soporta múltiples rangos por día.** → Aceptado (Non-Goals);
  el contrato de backend ya lo permite si se necesita ampliar después.
