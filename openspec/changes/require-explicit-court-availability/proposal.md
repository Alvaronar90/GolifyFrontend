## Why

Contraparte frontend del change `require-explicit-court-availability` ya implementado en el backend
(`F:\Golify\BackendGolify`): una cancha sin ninguna disponibilidad configurada dejó de aceptar
reservas (antes se aceptaba cualquier franja por "compatibilidad"). El backend ya está desplegado con
este cambio; del lado frontend la grilla mensual de disponibilidad del dueño ya refleja el nuevo
comportamiento sin cambios de código (lee `estadoDia` del backend, sin ningún default local), pero le
falta un encabezado de días de la semana que nunca existió — brecha real detectada durante el
propose del backend, no derivada de este change.

## Contrato de Backend consumido

Change-id de origen: `require-explicit-court-availability` (`F:\Golify\BackendGolify`). Del
`## Contrato de API` de su `design.md`: ningún endpoint/DTO cambia de forma, solo el valor por
defecto cuando no hay configuración:
- `GET /courts/{id}/availability?anio=&mes=`: `estadoDia` de un día sin fila en BD pasa de
  `DISPONIBLE` a `NO_DISPONIBLE`.
- `GET /courts/{id}/availability/{fecha}`: mismo cambio de default; `franjas` sigue siendo `[]` en
  ese caso (sin cambios).
- `POST /bookings`: una franja sobre cancha/fecha sin configuración pasa de `201` a `409`, mismo
  shape de error que el `409` ya existente de "fuera del horario disponible".

## What Changes

- Agregar una fila de encabezado con los 7 días de la semana (Lunes a Domingo) a la grilla mensual
  de `CalendarioDisponibilidad` — hoy no existe ningún encabezado, solo el selector de mes/año y las
  celdas de días.
- **Corrección real encontrada durante la implementación** (no era "sin cambios" como se pensó al
  proponer): la celda de cada día SÍ tenía un default local a verde —
  `porFecha.get(fecha)?.estadoDia === 'NO_DISPONIBLE' ? warning : success` — que cae en `success`
  cuando no hay entrada para esa fecha. En la práctica el backend siempre devuelve una entrada por
  cada día del mes, así que esta rama era inalcanzable hoy, pero invertía silenciosamente el
  contrato si el backend alguna vez devolviera un mes incompleto. Se corrigió a
  `estadoDia === 'DISPONIBLE' ? success : warning` — el default ahora es explícitamente "no
  disponible", igual que el nuevo default del backend. El modal de detalle de día
  (`DiaDisponibilidadModal.tsx`) sí queda sin cambios: no tiene ningún default de color, solo lista
  lo que el backend devuelve.
- Verificado (no requiere cambio): `BookingCreateScreen` no distingue "horario ocupado" de "cancha
  sin disponibilidad configurada" en el mensaje de error de `409` — ambos casos ya muestran "Ese
  horario ya no está disponible. Elegí otro.", mensaje genérico que sigue siendo válido para el caso
  nuevo. La pantalla nunca asumió "cancha sin configurar = reservable" (no lee `estadoDia` en
  absoluto, solo muestra franjas realmente ocupadas como referencia) — no hay ninguna suposición que
  romper.

## Capabilities

### New Capabilities
(ninguna)

### Modified Capabilities
- `courts`: el Requirement "Disponibilidad configurable de la cancha" agrega el encabezado de días de
  semana en la grilla mensual.

## Impact

- `src/courts/components/CalendarioDisponibilidad.tsx` (agregar fila de encabezado).
- Sin cambios en `src/courts/components/DiaDisponibilidadModal.tsx` ni en
  `src/bookings/BookingCreateScreen.tsx` — verificados y ya compatibles con el nuevo comportamiento
  del backend.
