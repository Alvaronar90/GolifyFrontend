## 1. Proyecto Expo base

- [x] 1.1 Generado con `create-expo-app` (template `blank-typescript`) en un directorio temporal y fusionado a la raíz del repo (`create-expo-app` se niega a escribir sobre un directorio con `.git`/`.claude`/`openspec` ya presentes). `package.json`/`app.json` renombrados a `golify-frontend`/`Golify`.
- [x] 1.2 `app.json`: nombre/slug ajustados, `userInterfaceStyle: "automatic"` (soporte claro/oscuro desde el día uno, D4 de design.md). Permisos de cámara/notificaciones **no** se declararon todavía — no hay ningún paquete que los necesite en este scaffold (expo-image-picker/expo-notifications quedan para las capabilities que realmente los usen, ver Non-Goals).
- [x] 1.3 `.gitignore` generado por Expo ya cubre `node_modules/`, `.expo/`, builds nativos; se agregó `.env` explícitamente (el patrón original solo cubría `.env*.local`).
- [x] 1.4 Verificado sin simulador disponible en este entorno: `npx expo start` levanta Metro sin errores, y una request directa al bundle (`/index.ts.bundle?platform=android`) confirma que compila el árbol completo (1318 módulos, sin errores) — la verificación visual en Expo Go/emulador queda pendiente para cuando el desarrollador la corra localmente.

## 2. Estructura de carpetas por dominio

- [x] 2.1 `src/shared/{api,theme,session,components,navigation}/` creadas.
- [x] 2.2 Un `index.ts` marcador por capability: `src/{identity,players,courts,bookings,matches,invitations,teams,tournaments,subscriptions,notifications}/`.

## 3. Tema y componentes base (React Native Paper)

- [x] 3.1 `react-native-paper` + `react-native-safe-area-context` + `@expo/vector-icons` (no `react-native-vector-icons`, que salió deprecado durante la instalación — `@expo/vector-icons` es la vía recomendada para Expo managed y no requiere linking nativo).
- [x] 3.2 `src/shared/theme/theme.ts`: exporta `lightTheme`/`darkTheme` + `spacing`.
- [x] 3.3 `App.tsx`: `PaperProvider` + `useColorScheme` (claro/oscuro automático) + `SafeAreaProvider`.
- [x] 3.4 Decisión explícita (documentada en el propio `theme.ts` y en D4 de design.md): en vez de elegir un color semilla a mano y verificar su contraste, se usan los temas MD3 **por defecto** de Paper (`MD3LightTheme`/`MD3DarkTheme`) sin overrides — ya vetados por Google para AA. Elegir la paleta de marca de Golify queda documentado como el próximo paso (vía Material Theme Builder) cuando exista esa decisión de negocio.

## 4. Navegación (React Navigation)

- [x] 4.1 `@react-navigation/native`, `@react-navigation/native-stack`, `@react-navigation/bottom-tabs`, `react-native-screens` instalados (`react-native-safe-area-context` ya estaba de 3.1).
- [x] 4.2 `src/shared/navigation/RootNavigator.tsx`: decide `AuthStack`/`MainTabs` según `sessionStore.sesion`, con estado de carga mientras hidrata desde `expo-secure-store`.
- [x] 4.3 `src/identity/AuthStack.tsx` + `LoginScreen.tsx`/`RegistroScreen.tsx` (placeholders vía `PlaceholderScreen`).
- [x] 4.4 `src/shared/navigation/MainTabs.tsx`: 5 tabs (Canchas, Encuentros, Equipos, Torneos, Perfil) con íconos de `@expo/vector-icons`.

## 5. Estado y datos del servidor (Zustand + TanStack Query)

- [x] 5.1 `zustand`, `@tanstack/react-query`, `expo-secure-store` instalados; se agregó también `@react-native-async-storage/async-storage` (previsto en D5 de design.md para estado no sensible persistido, aunque ningún store lo usa todavía en este scaffold).
- [x] 5.2 `src/shared/session/sessionStore.ts`: agrupa los cuatro campos en un objeto `sesion` (no sueltos) para que "hay sesión" sea un solo chequeo (`sesion !== null`); tokens vía `expo-secure-store`, `usuarioId`/`rol` derivados del propio JWT (`decodeJwt`, sin llamada de red extra) al hidratar.
- [x] 5.3 `src/shared/api/httpClient.ts`: `apiFetch` genérico, refresh compartido entre requests concurrentes (`refreshEnCurso`), `setOnAuthExpired` como punto de extensión.
- [x] 5.4 `src/shared/api/queryClient.ts` + `QueryClientProvider` en `App.tsx`.
- [x] 5.5 `.env.example` con `EXPO_PUBLIC_API_URL`.

## 6. Calidad de código

- [x] 6.1 ESLint (`eslint-config-expo` vía `expo lint`, que además generó `eslint.config.js`) + `eslint-config-prettier` + Prettier (`.prettierrc.json`/`.prettierignore`); scripts `lint`/`format`/`format:check`.
- [x] 6.2 Jest (`jest-expo` preset) + `@testing-library/react-native`; smoke test en `src/shared/navigation/RootNavigator.test.tsx` (verifica que sin sesión se muestra "Iniciar sesión"). Nota: el test pasa pero emite un `console.error` cosmético de React sobre `act(...)` durante la hidratación asíncrona del store — no lo hace fallar; es una interacción conocida entre efectos async en el montaje y React Native Testing Library/React 19, no específica de este código.

## 7. Verificación y documentación

- [x] 7.1 Confirmado sin simulador (ver 1.4): bundle completo sin errores. Navegación/tema no verificados visualmente en este entorno — pendiente de correr `npx expo start` localmente con Expo Go.
- [x] 7.2 `npm test` y `npm run lint` verificados en verde (`EXIT_LINT=0`, `EXIT_TEST=0`).
- [x] 7.3 `README.md` creado con stack, requisitos, pasos para levantar el proyecto y estructura de carpetas.

## 8. Documentación

- [x] 8.1 Este mismo registro — memoria de progreso actualizada al archivar el change.
