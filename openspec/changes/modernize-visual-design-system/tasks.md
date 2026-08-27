## 1. Design tokens

- [x] 1.1 Definir paleta de color (seed deportivo, alto contraste) en Material Theme Builder y
      exportar JSON claro/oscuro — hecho a mano en `colors.ts` (seed #0F7D4E verde esmeralda +
      #1E56E5 azul; regenerable vía Material Theme Builder pegando el mismo seed)
- [x] 1.2 Crear `src/shared/theme/colors.ts` con los 15 tokens semánticos (`primary`, `primaryDark`,
      `primaryLight`, `secondary`, `background`, `surface`, `surfaceSecondary`, `text`,
      `textSecondary`, `textDisabled`, `border`, `success`, `warning`, `error`, `info`, `disabled`)
      para modo claro y oscuro
- [x] 1.3 Crear `src/shared/theme/typography.ts` (familia, H1, H2, H3, Title, Subtitle, Body,
      BodySmall, Caption, Label, Button)
- [x] 1.4 Extender `src/shared/theme/theme.ts` (`spacing`) con `xxl`
- [x] 1.5 Crear `src/shared/theme/radius.ts` (escala de border radius)
- [x] 1.6 Crear `src/shared/theme/shadows.ts` (niveles de sombra/elevación)
- [x] 1.7 Actualizar `src/shared/theme/theme.ts` para combinar los tokens nuevos con
      `MD3LightTheme`/`MD3DarkTheme` de Paper (generar familia tonal completa a partir del seed, no
      solo sobrescribir `colors.primary`)
- [ ] 1.8 (Opcional) Instalar y cargar fuente tipográfica custom vía `expo-font`/
      `@expo-google-fonts` con fallback a fuente de sistema si la carga falla — **omitido**: fuera de
      alcance por ahora, `typography.ts` ya centraliza `fontFamily` en un único punto editable
- [x] 1.9 Verificar `npx tsc --noEmit`, `npm run lint`, `npm test` en verde tras crear los tokens
      (ningún import roto, ninguna pantalla debería fallar todavía) — 39/39 suites, 247/247 tests

## 2. Componentes compartidos

- [x] 2.1 Crear `src/shared/components/Button.tsx` (variantes Primary/Secondary/Outline/Ghost/
      Danger sobre `Button` de Paper; estados default/pressed/disabled/loading; reenvía `testID` y
      props no reconocidas) — `AppButton`
- [x] 2.2 Crear tests de `Button.tsx` (una variante por estado, verificar reenvío de `testID`/
      `onPress`, estado `loading` deshabilita el botón)
- [x] 2.3 Crear `src/shared/components/Card.tsx` (padding/radio/borde/sombra desde tokens, sobre
      `Card` de Paper) — `AppCard`
- [x] 2.4 Crear tests de `Card.tsx`
- [x] 2.5 Crear `src/shared/components/LoadingState.tsx` (reemplaza el patrón `styles.centro` +
      `ActivityIndicator` repetido)
- [x] 2.6 Crear `src/shared/components/EmptyState.tsx` (mensaje contextual configurable)
- [x] 2.7 Crear `src/shared/components/ErrorState.tsx` (mensaje + botón "Reintentar" que recibe un
      callback `onRetry`, sin lógica de reintento propia)
- [x] 2.8 Crear tests de `LoadingState`/`EmptyState`/`ErrorState` (incl. que `onRetry` se invoque al
      presionar el botón) — `states.test.tsx`
- [x] 2.9 Estandarizar inputs: envolver `TextInput`/`HelperText` de Paper en un componente de campo
      compartido con estados focus/error/disabled consistentes, sin tocar reglas de validación —
      `AppTextField`
- [x] 2.10 Crear tests del componente de input compartido

## 3. Navegación visual

- [x] 3.1 Aplicar tokens de color/tipografía a `screenOptions` de `MainTabs.tsx` (tab activa vs.
      inactiva distinguible por color Y un segundo indicador visual, no solo color) — icono
      relleno/outline por tab (excepto Encuentros) + peso de label vía `tabBarLabel`
- [x] 3.2 Reemplazar offsets numéricos crudos del badge de notificaciones (`top: 8, right: 8`) por
      tokens de spacing
- [x] 3.3 Aplicar tokens de color/tipografía a headers de `RootNavigator.tsx` y a los stacks
      anidados (`CourtsStack`, `MatchesStack`, `TeamsStack`, `TournamentsStack`, `ProfileStack`) —
      hook compartido `useAppHeaderOptions`; `RootNavigator` además migrado a `LoadingState`/
      `ErrorState`
- [x] 3.4 Verificar que las rutas, nombres de pantalla y estructura de stacks/tabs no cambiaron
      (`npm test` de `RootNavigator.test.tsx` sigue en verde) — 43/43 suites, 261/261 tests

## 4. Migración de pantallas — identity

- [x] 4.1 Migrar `LoginScreen.tsx` a tokens/componentes compartidos
- [x] 4.2 Migrar `RegistroScreen.tsx` a tokens/componentes compartidos
- [x] 4.3 Correr suite completa (`tsc`, `lint`, `test`) tras el módulo `identity` — verde

## 5. Migración de pantallas — players

- [x] 5.1 Migrar `MyProfileScreen.tsx`
- [x] 5.2 Migrar `PlayerProfileScreen.tsx`
- [x] 5.3 Correr suite completa tras el módulo `players` — verde

## 6. Migración de pantallas — courts

- [x] 6.1 Migrar `CourtsHomeScreen.tsx` — sin estilos propios (solo bifurca por rol), nada que migrar
- [x] 6.2 Migrar `CourtsSearchScreen.tsx`
- [x] 6.3 Migrar `CourtDetailScreen.tsx`
- [x] 6.4 Migrar `CourtFormScreen.tsx`
- [x] 6.5 Migrar `MyCourtsScreen.tsx`
- [x] 6.6 Correr suite completa tras el módulo `courts` — verde

## 7. Migración de pantallas — bookings

- [x] 7.1 Migrar `BookingCreateScreen.tsx`
- [x] 7.2 Migrar `BookingDetailScreen.tsx` — "Confirmar cancelación" pasa a variant danger
- [x] 7.3 Migrar `MyBookingsScreen.tsx`
- [x] 7.4 Migrar `PaymentProofsScreen.tsx` — "Rechazar" pasa a variant danger
- [x] 7.5 Migrar `PaymentMethodsScreen.tsx` — "Eliminar" pasa a variant danger
- [x] 7.6 Correr suite completa tras el módulo `bookings` — verde

## 8. Migración de pantallas — matches

- [x] 8.1 Migrar `MatchesSearchScreen.tsx`
- [x] 8.2 Migrar `MatchCreateScreen.tsx`
- [x] 8.3 Migrar `MatchDetailScreen.tsx` — "Confirmar cancelación" pasa a variant danger
- [x] 8.4 Migrar `MyMatchesScreen.tsx`
- [x] 8.5 Correr suite completa tras el módulo `matches` — verde

## 9. Migración de pantallas — teams e invitations

- [x] 9.1 Migrar `TeamsSearchScreen.tsx`
- [x] 9.2 Migrar `TeamFormScreen.tsx`
- [x] 9.3 Migrar `TeamDetailScreen.tsx` — "Expulsar"/"Confirmar disolución" pasan a variant danger
- [x] 9.4 Migrar `MyTeamsScreen.tsx`
- [x] 9.5 Migrar `TeamInvitationsScreen.tsx` — wrapper fino sobre SentInvitationsPanel, nada propio
- [x] 9.6 Migrar `InvitationsInboxScreen.tsx` — "Rechazar" pasa a variant danger
- [x] 9.7 Migrar `SentInvitationsPanel.tsx` (componente compartido de invitaciones enviadas) —
      "Cancelar" pasa a variant danger
- [x] 9.8 Migrar `SentInvitationsScreen.tsx` — wrapper fino sobre SentInvitationsPanel, nada propio
- [x] 9.9 Correr suite completa tras `teams`/`invitations` — verde

## 10. Migración de pantallas — subscriptions

- [x] 10.1 Migrar `MySubscriptionScreen.tsx`
- [x] 10.2 Migrar `SubscriptionsAdminScreen.tsx` — "Revocar Premium" pasa a variant danger
- [x] 10.3 Correr suite completa tras el módulo `subscriptions` — verde

## 11. Migración de pantallas — tournaments

- [x] 11.1 Migrar `TournamentsSearchScreen.tsx`
- [x] 11.2 Migrar `TournamentFormScreen.tsx`
- [x] 11.3 Migrar `TournamentDetailScreen.tsx` — "Confirmar cancelación" pasa a variant danger
- [x] 11.4 Migrar `MyTournamentsScreen.tsx`
- [x] 11.5 Migrar `TournamentInvitationsScreen.tsx` — wrapper fino sobre SentInvitationsPanel
- [x] 11.6 Migrar `TournamentBracketScreen.tsx`
- [x] 11.7 Migrar `TournamentStandingsScreen.tsx`
- [x] 11.8 Migrar `MatchResultFormScreen.tsx`
- [x] 11.9 Correr suite completa tras el módulo `tournaments` — verde (8/8 suites, 49/49 tests)

## 12. Migración de pantallas — notifications

- [x] 12.1 Migrar `NotificationsInboxScreen.tsx`
- [x] 12.2 Reemplazar el hex hardcodeado `borderLeftColor: '#6750A4'` (línea 115) por el token
      semántico más cercano — `theme.colors.secondary` (vía `useTheme()`, resuelve claro/oscuro)
- [x] 12.3 Correr suite completa tras el módulo `notifications` — verde

## 13. Consistencia (Fase 5)

- [x] 13.1 Barrer `src/**/*.tsx` (excluyendo tests) buscando colores hex literales fuera de los
      archivos de tokens y corregir los que aparezcan — cero hex fuera de `colors.ts` (el único
      existente, en `notifications`, ya corregido en 12.2)
- [x] 13.2 Barrer `padding`/`margin`/`borderRadius`/`fontSize` numéricos crudos fuera de los
      archivos de tokens y reemplazar por tokens donde corresponda — solo `CampoFecha.web.tsx`
      tenía (ver 13.4)
- [x] 13.3 Revisar que ningún `StyleSheet.create` quedó duplicando un patrón ya cubierto por un
      componente compartido (ej. un `styles.centro` de loading/error/vacío no migrado) — los únicos
      `styles.centro` restantes son excepciones deliberadas (empty+CTA de `MyCourtsScreen`, widget
      inline pequeño de asistencia en `PlayerProfileScreen`) y los propios componentes compartidos.
      También migrado `CampoFecha.tsx` (botón trigger nativo) a `AppButton` por consistencia.
- [x] 13.4 Migrar `CampoFecha.web.tsx` (radius/fontSize/gap crudos) a los tokens correspondientes,
      preservando que siga siendo un `<input>` DOM nativo funcional en web — `padding` asimétrico
      del `<input>` queda como valor fino intencional (documentado), sin equivalente limpio en la
      escala de tokens

## 14. Validación final (Fase 6)

- [x] 14.1 `npx tsc --noEmit` sin errores
- [x] 14.2 `npm run lint` sin errores
- [x] 14.3 `npm test` — los 247 tests existentes (más los nuevos de componentes compartidos) en
      verde — 43/43 suites, 261/261 tests (247 originales + 14 nuevas de `shared/components`)
- [x] 14.4 `npx expo export --platform web` compila sin errores — 1056 módulos, bundle generado sin
      warnings/errores (carpeta `dist` de salida borrada tras la verificación, no se commitea)
- [ ] 14.5 Verificación manual con `expo start` (o `run`): login, navegación entre las 5 tabs, un
      flujo de reserva y un flujo de encuentro renderizan correctamente en modo claro y oscuro —
      **no realizada**: este entorno no tiene un emulador/navegador interactivo disponible para
      Claude Code; queda pendiente de que el usuario la haga antes de dar el cambio por cerrado
- [x] 14.6 Confirmar que ninguna llamada a la API, ruta, endpoint, validación o store fue modificada
      (revisar diff de `hooks/`, `api/`, `stores` — debe estar vacío) — confirmado vía `git status`/
      `git diff --stat`: ningún archivo bajo `*/api/`, `*/hooks/` ni `shared/session`/`shared/api`
      fue tocado por esta migración (el diff de `sessionStore.ts` es trabajo previo no relacionado,
      ya presente sin commitear antes de este change)
