## 1. API y tipos

- [x] 1.1 `courts/api/types.ts`: eliminar `HorarioAtencion`/`horarioAtencion` de `Court`/
      `CourtFormRequest`; agregar `EstadoDia`, `EstadoFranja`, `DiaDisponibilidad`,
      `FranjaDisponibilidad`, `DetalleDiaDisponibilidad`, `AplicarConfiguracionBaseRequest`,
      `AplicarConfiguracionBaseResponse`.
- [x] 1.2 `courts/api/courtsApi.ts`: 5 funciones nuevas (`aplicarConfiguracionBaseDisponibilidad`,
      `obtenerCalendarioDisponibilidad`, `obtenerDetalleDiaDisponibilidad`,
      `editarEstadoDiaDisponibilidad`, `editarFranjaDisponibilidad`).

## 2. Hooks

- [x] 2.1 `useAvailabilityCalendar(canchaId, anio, mes)` — `useQuery`.
- [x] 2.2 `useAvailabilityDayDetail(canchaId, fecha)` — `useQuery`, `enabled: !!fecha`.
- [x] 2.3 `useApplyBaseConfig(canchaId)` — `useMutation`, invalida
      `['courts', 'availability', canchaId]` (prefijo) al éxito.
- [x] 2.4 `useEditDayStatus(canchaId)` / `useEditSlot(canchaId)` — `useMutation`, misma invalidación.

## 3. Componentes compartidos nuevos

- [x] 3.1 `SelectorMultiple` (chips `AppButton`, genérico `{valor, etiqueta}`) — design.md
      Decisión #2.
- [x] 3.2 Helper de etiqueta 12h (`"18:00" → "6:00 PM"`) y lista de las 24 horas en punto.

## 4. Pantalla de disponibilidad

- [x] 4.1 `ConfiguracionBaseForm`: selector de año (`SegmentedButtons`, actual + 2 siguientes),
      meses/días de la semana/horas (`SelectorMultiple`), validación en cliente (al menos un mes,
      un día y una hora antes de habilitar el envío), botón "Aplicar".
- [x] 4.2 `CalendarioDisponibilidad`: filtro año/mes, grilla de 7 columnas (design.md Decisión #3),
      color por `estadoDia` (tokens `success`/`warning` de `colors.ts`, resueltos vía
      `useColorScheme` — mismo criterio que `App.tsx`, primer consumo real de esos tokens
      extendidos), `onPress` por día que abre el modal.
- [x] 4.3 `DiaDisponibilidadModal`: `SegmentedButtons` para el estado del día completo (envuelto en
      un `View` con testID propio para que los tests puedan escoparlo con `within(...)`, ya que
      "Disponible"/"No disponible" también aparecen en cada fila de franja); lista de franjas
      dentro de `Dialog.ScrollArea` (24 filas no entran sin scroll) con selector de estado por
      franja (incluida `OCUPADA`); estados de carga/error.
- [x] 4.4 `CourtAvailabilityScreen`: compone los dos anteriores (`ConfiguracionBaseForm` +
      `CalendarioDisponibilidad`, que a su vez renderiza `DiaDisponibilidadModal`).

## 5. Integración con pantallas existentes

- [x] 5.1 `MyCourtsScreen.tsx`: nuevo botón "Disponibilidad" por cancha, navega a
      `CourtAvailability`.
- [x] 5.2 `CourtsStack.tsx`: nueva ruta `CourtAvailability: {canchaId: string}`.
- [x] 5.3 `CourtFormScreen.tsx`: quita `HorarioAtencionEditor` y `horarioAtencion` del payload.
- [x] 5.4 `CourtDetailScreen.tsx`: quita la sección de horario de atención.
- [x] 5.5 Eliminar `courts/components/HorarioAtencionEditor.tsx`.

## 6. Pruebas

- [x] 6.1 `CourtAvailabilityScreen.test.tsx`: aplicar configuración base actualiza el calendario;
      envío incompleto bloqueado en cliente; cambiar el filtro de mes vuelve a consultar; abrir un
      día consulta el detalle; cambiar estado de día refresca modal+calendario; marcar una franja
      `OCUPADA` refresca solo esa franja; error de red con reintentar. 7/7 verde.
- [x] 6.2 `CourtFormScreen.test.tsx`: quitados los 2 casos de horario de atención que ya no
      aplican (definir horario válido, rango inválido); `horarioAtencion` fuera de los payloads
      esperados.
- [x] 6.3 `CourtDetailScreen.test.tsx`: quitado el caso "muestra el horario de atención cuando está
      definido"; `horarioAtencion` fuera del fixture.
- [x] 6.4 `MyCourtsScreen.test.tsx`: nuevo test, el botón "Disponibilidad" navega con el `canchaId`
      correcto.
- [x] 6.5 `npx tsc --noEmit` limpio; suite completa 391/392 verde (único fallo: el mismo flake
      preexistente de `RootNavigator.test.tsx`, no relacionado).

## 7. Documentación

- [ ] 7.1 Confirmar que `openspec/docs/Ajuste — Configuración de disponibilidad de canchas.md`
      (repo backend) queda cubierto una vez este change quede archivado.
