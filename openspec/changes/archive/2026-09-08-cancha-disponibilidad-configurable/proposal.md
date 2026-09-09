## Why

`docs/Ajuste — Configuración de disponibilidad de canchas.md` (backend) pide reemplazar el editor de
"Horario de atención" (un rango por día de la semana, puramente informativo) del formulario de
cancha por una configuración de disponibilidad real: base (año/meses/días de semana/horas) que
genera un calendario, con excepciones por fecha (día completo y franjas individuales, incluido
marcar una franja "Ocupada" manualmente). El backend ya implementó y archivó el contrato
(`cancha-disponibilidad-configurable`) y ya lo usa para validar `POST /bookings`.

## Contrato de Backend consumido

Cita textual de `## Contrato de API` en el `design.md` archivado del backend
(`openspec/changes/archive/2026-09-08-cancha-disponibilidad-configurable/design.md`, mismo
change-id). **Corrección respecto al texto original:** ese documento dice que
`PUT .../slots/{horaInicio}` responde `404` si `horaInicio` no es una hora en punto válida — el
código realmente implementado (verificado directamente, no asumido) usa
`ParametroDeConsultaInvalidoException`, que el `CourtsExceptionHandler` mapea a `400`, igual que las
demás validaciones de esta funcionalidad. El frontend debe manejar `400`, no `404`, para ese caso.

> Todos los endpoints nuevos bajo `/courts/{id}/availability` requieren `hasAnyRole('DUENO_CANCHA',
> 'ADMIN')`, y si es `DUENO_CANCHA` MUST ser el dueño de esa cancha específica (403 si no). `{id}`
> inexistente → 404.
>
> **`POST /courts/{id}/availability/base-config`**
> Request: `{anio: int, meses: int[] (1-12, sin duplicados), diasSemana: string[] (LUNES..DOMINGO),
> horas: string[] (formato "HH:mm", en punto, "00:00".."23:00")}`. Todos los campos obligatorios y
> no vacíos. `anio` MUST ser el año actual o uno de los siguientes dos (400 si no). Response `200`:
> `{fechasCreadas: int, fechasYaExistentes: int}`. `400` si algún campo es inválido.
>
> **`GET /courts/{id}/availability?anio=&mes=`**
> Response `200`: `{items: [{fecha: "YYYY-MM-DD", estadoDia: "DISPONIBLE"|"NO_DISPONIBLE"}]}` — una
> entrada por cada día del mes solicitado; una fecha sin configurar se reporta como `DISPONIBLE`.
> `400` si `anio`/`mes` faltan o son inválidos.
>
> **`GET /courts/{id}/availability/{fecha}`** (`fecha` = `YYYY-MM-DD`)
> Response `200`: `{fecha, estadoDia, franjas: [{horaInicio, horaFin, estado:
> "DISPONIBLE"|"NO_DISPONIBLE"|"OCUPADA"}]}` — `franjas` vacío si la fecha nunca se configuró.
>
> **`PATCH /courts/{id}/availability/{fecha}`**
> Request: `{estadoDia: "DISPONIBLE"|"NO_DISPONIBLE"}`. Sobreescribe el día, inicializando las 24
> franjas si la fecha nunca se había tocado. Response `200` con el mismo shape que el `GET` de
> detalle.
>
> **`PUT /courts/{id}/availability/{fecha}/slots/{horaInicio}`** (`horaInicio` = `HH:mm`)
> Request: `{estado: "DISPONIBLE"|"NO_DISPONIBLE"|"OCUPADA"}`. Sobreescribe esa franja puntual.
> Response `200` con el mismo shape que el `GET` de detalle.
>
> `POST /bookings` gana un motivo de rechazo nuevo bajo el mismo `409` ya documentado (mensaje
> distinto para "fuera de la disponibilidad configurada" vs. "ya reservada").

## What Changes

- `CourtFormScreen.tsx`/`HorarioAtencionEditor.tsx`: se elimina el editor de horario de atención del
  formulario de creación/edición — `horarioAtencion` deja de existir en el contrato de `Court`/
  `CourtFormRequest`.
- Nueva pantalla `CourtAvailabilityScreen` (ruta nueva `CourtAvailability: {canchaId}` en
  `CourtsStack`, alcanzable desde `MyCourtsScreen` con un botón "Disponibilidad" — mismo patrón que
  el botón ya existente "Medios de pago"), con:
  - Formulario de configuración base: selector de año (actual + 2 siguientes), meses (multi),
    días de la semana (multi), horas (multi, 24 opciones, formato 12h para mostrar).
  - Calendario mensual (filtro año/mes) con color por día (verde disponible, amarillo no
    disponible).
  - Modal de detalle de día: cambiar el estado del día completo, y editar franjas individuales
    (incluida la opción "Ocupada" manual).
- `BookingCreateScreen`: sin cambios de comportamiento en este change — sigue mostrando franjas
  ocupadas de solo lectura sin selector; mostrar solo franjas `DISPONIBLE` como seleccionables queda
  fuera de alcance (mejora de UX futura, no bloqueante — el `409` nuevo ya la protege igual que
  cualquier otro rechazo del backend).

## Capabilities

### Modified Capabilities
- `courts`: reemplaza el requirement de horario de atención por la disponibilidad configurable
  (mismo mirror que el backend).

## Impact

- `src/courts/api/types.ts`: elimina `HorarioAtencion`/`horarioAtencion`; agrega
  `EstadoDia`/`EstadoFranja`/`DiaDisponibilidad`/`FranjaDisponibilidad`/
  `DetalleDiaDisponibilidad`/`AplicarConfiguracionBaseRequest`/`AplicarConfiguracionBaseResponse`.
- `src/courts/api/courtsApi.ts`: 5 funciones nuevas para los endpoints de arriba.
- `src/courts/hooks/`: 5 hooks nuevos (calendario, detalle de día, aplicar base, editar día, editar
  franja).
- `src/courts/components/HorarioAtencionEditor.tsx`: eliminado.
- `src/courts/CourtFormScreen.tsx`: quita el editor de horario.
- `src/courts/MyCourtsScreen.tsx`: nuevo botón "Disponibilidad" por cancha.
- `src/courts/CourtsStack.tsx`: nueva ruta `CourtAvailability`.
- Nuevos: `CourtAvailabilityScreen.tsx` y sus subcomponentes (formulario de base, calendario, modal
  de día).
