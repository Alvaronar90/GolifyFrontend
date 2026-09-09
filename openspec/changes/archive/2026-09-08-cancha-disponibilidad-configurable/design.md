## Context

Ver `proposal.md - Why` y `- Contrato de Backend consumido`. Estado actual relevante:
- `HorarioAtencionEditor.tsx` (un rango por día de semana, `Checkbox.Item` de Paper) se elimina por
  completo — reemplazado, no ampliado.
- `CourtFormScreen.tsx` maneja campos no-`Controller`-compatibles (`departamentoId`/`municipioId`
  vía `UbicacionSelect`) con `Controller`es invisibles + `setValue(..., {shouldValidate:true})` —
  mismo patrón ya establecido si hiciera falta, pero este change no lo necesita: la configuración de
  disponibilidad vive en una pantalla separada con su propio estado local, no dentro de este form.
- No existe ningún componente de calendario/grilla en el repo — se construye uno mínimo (grid de 7
  columnas por semana) sin librería externa (ninguna en el CDN allow-list del proyecto aplica aquí,
  y esto corre en Expo/React Native, no en un artifact web).
- El patrón "chip" (`AppButton` alternando `variant: 'primary' | 'outline'` como toggle) ya existe
  en el repo (ej. el checklist de asistencia de `MatchDetailScreen`) — se reutiliza para las
  selecciones múltiples (horas/meses/días de la semana) en vez de introducir un componente de UI
  nuevo.

## Goals / Non-Goals

**Goals:**
- Cubrir el flujo completo del documento del usuario: configuración base → calendario → excepción
  por día/franja, incluida la franja `OCUPADA` manual.
- Reusar patrones ya establecidos (`SegmentedButtons` para selección única, chips `AppButton` para
  selección múltiple, `AppModal` para el modal de día) — sin introducir dependencias nuevas.

**Non-Goals:**
- `BookingCreateScreen` no cambia en este change (sigue con franjas ocupadas de solo lectura, sin
  selector) — mostrar solo franjas `DISPONIBLE` como seleccionables es una mejora de UX futura, no
  bloqueante (el `409` nuevo del backend ya protege la reserva real).
- No se implementa una grilla de calendario con librería externa — una grilla simple de 7 columnas
  construida a mano alcanza para el caso de uso (un mes a la vez, sin swipe entre meses).
- No se agrega el "Reservada" combinando reservas reales — ver Decisión #2 del backend: ese merge
  no es responsabilidad de esta pantalla (que solo gestiona configuración), no del flujo de reserva.

## Decisions

**1. Configuración de disponibilidad vive en una pantalla nueva (`CourtAvailabilityScreen`),
alcanzable con un botón "Disponibilidad" desde `MyCourtsScreen` — no dentro de `CourtFormScreen`.**
El documento original la pide "en el formulario de creación de canchas", pero una cancha no existe
todavía durante el registro (no hay `canchaId` para asociar la configuración) y el formulario ya es
extenso; separar la pantalla evita mezclar dos formularios de tamaño y ciclo de vida muy distintos
(datos básicos de la cancha vs. un calendario con dos niveles de edición) y sigue el mismo patrón ya
usado para "Medios de pago"/"Comprobantes" (botones por cancha en `MyCourtsScreen`, cada uno a su
propia pantalla).

**2. Un solo componente reusable `SelectorMultiple` (chips `AppButton`) para horas/meses/días de la
semana**, en vez de tres componentes casi idénticos. Genérico sobre `{valor, etiqueta}`, sin lógica
de negocio propia (el llamador decide qué representa cada opción).

**3. Grilla de calendario propia, alineada por día de la semana (7 columnas, celdas vacías antes
del día 1 según su `getDay()`).** Sin librería externa — el cálculo de alineación es trivial
(`new Date(anio, mes-1, 1).getDay()` ajustado a semana-que-empieza-lunes) y no justifica una
dependencia nueva para un mes a la vez.

**4. El modal de día (`DiaDisponibilidadModal`) consulta `GET /courts/{id}/availability/{fecha}`
recién al abrirse (`enabled: fecha != null`), no precarga los 31 días del mes.** Evita 31 requests
por cada vista de calendario — el usuario típicamente edita pocos días excepcionales, no todos.

**5. El formulario de configuración base y el calendario comparten la misma cancha pero query keys
independientes; aplicar la base invalida el prefijo `['courts', 'availability', canchaId]`
completo** (calendario + cualquier detalle de día ya cacheado), mismo criterio ya usado en
`useUpdateCourtStatus` para el prefijo `['courts']`.

## Risks / Trade-offs

- **[Riesgo] La grilla de calendario propia es más simple que un calendario real (sin swipe entre
  meses, sin vista de año).** → Aceptado: el filtro año/mes ya cubre navegar a cualquier mes, solo
  con un paso extra (elegir el mes en vez de deslizar); no hay precedente de gestos swipe en el
  repo para justificar la complejidad de agregarlo acá.
- **[Riesgo] 24 chips de hora en una sola pantalla pueden verse densos en un teléfono angosto.** →
  Aceptado: se usa `flexWrap` para que se acomoden en varias filas; no hay una alternativa más
  compacta ya establecida en el repo (ej. un time-picker nativo no soporta selección múltiple).
