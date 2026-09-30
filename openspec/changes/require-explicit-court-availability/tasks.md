## 1. Encabezado de días de la semana

- [x] 1.1 Agregada `DIAS_SEMANA_ABREVIADOS` y la fila de encabezado
      (`testID="disponibilidad-calendario-encabezado"`) con 7 celdas del mismo ancho (`100/7%`) que
      las celdas de días, renderizada encima de `styles.grilla`. **Hallazgo real durante la
      implementación** (corrige una suposición del proposal): la celda de cada día tenía un default
      local a `colores.success` (verde) cuando no había entrada para esa fecha —
      `estadoDia === 'NO_DISPONIBLE' ? warning : success`. Se corrigió a
      `estadoDia === 'DISPONIBLE' ? success : warning`, alineando el default local con el nuevo
      default del backend (ver proposal.md, sección "What Changes" actualizada).
- [x] 1.2 Verificado por lectura: el encabezado usa el mismo ancho de columna (`100/7%`) y
      `flexDirection: row` sin offset propio — igual que `styles.grilla`, así que queda alineado para
      cualquier mes independientemente del offset de `celdasDelMes`.

## 2. Tests

- [x] 2.1 Agregado test "el calendario muestra un encabezado con los 7 días de la semana" en
      `CourtAvailabilityScreen.test.tsx` (con `within(...)` sobre el encabezado, porque "Mar" colisiona
      con la etiqueta del mes de Marzo en el selector de mes si se busca con `getByText` global).
- [x] 2.2 Agregado test "un mes sin ninguna configuración no pinta ningún día como disponible
      (verde)": con `calendarioVacio()`, la celda del día 1 tiene `backgroundColor: lightColors.warning`,
      nunca `lightColors.success`. Ambos tests pasan (`npx jest CourtAvailabilityScreen.test.tsx` →
      9/9 verde).

## 3. Verificación de no-regresión en `BookingCreateScreen`

- [x] 3.1 Confirmado por lectura de `BookingCreateScreen.tsx`: `mensajeError` mapea cualquier `409` a
      "Ese horario ya no está disponible. Elegí otro." sin distinguir sub-causas — mensaje genérico
      correcto también para "cancha sin disponibilidad configurada". La pantalla nunca leyó
      `estadoDia` ni asumió "sin configurar = reservable" (solo muestra franjas realmente ocupadas
      como referencia de solo lectura), así que no había ninguna suposición que romper. Sin cambio de
      código.

## 4. Suite y validación

- [x] 4.1 `npx jest` completo: 393/394 tests verdes. El único fallo
      (`RootNavigator.test.tsx › la campana de notificaciones muestra un indicador...`) es
      preexistente y no relacionado — confirmado corriendo el mismo test sobre el código base sin mis
      cambios (`git stash` / re-run / `git stash pop`), falla igual (`Unable to find an element with
      testID: campana-notificaciones-indicador`). No es una regresión de este change.
- [x] 4.2 `openspec validate require-explicit-court-availability --strict` → "Change
      'require-explicit-court-availability' is valid".
