## Context

Ver `proposal.md` para la motivación y las tres decisiones técnicas ya confirmadas con el usuario
(Expo, React Native Paper, Zustand + TanStack Query). Este repo arranca desde cero — no hay
`package.json` ni código todavía, solo `openspec/` (`project.md`, `config.yaml`,
`docs/Arquitectura.md`, compartido con backend). `project.md` ya fija los módulos esperados
(`bookings`, `courts`, `matches`, `invitations`, `teams`, `tournaments`, `subscriptions`,
`notifications`) y varias decisiones de negocio relevantes para UI (reserva Informal vs Protegida,
desplazamiento, ventana de cancelación de 2h, ventana de asistencia de 24h, suspensión por
downgrade) — este scaffold no las implementa, pero la estructura de carpetas y el tema visual deben
dejar espacio natural para ellas.

## Goals / Non-Goals

**Goals:**
- Un esqueleto de app que arranca (`expo start`), navega entre un stack de auth y un shell de tabs,
  y tiene el cliente HTTP + manejo de sesión ya resueltos, para que cada capability futura solo
  tenga que agregar pantallas y llamadas reales — no volver a resolver infraestructura.
- Un tema visual (React Native Paper) que ya exprese "intuitivo, moderno, orientado a todo público":
  paleta con contraste AA mínimo, tipografía legible por defecto, tamaños táctiles accesibles — no
  un tema por defecto sin curar.
- Manejo de estado con una separación clara: Zustand para estado de sesión/UI (vive en el cliente,
  no viene del servidor), TanStack Query para todo lo que sí viene del backend (nunca duplicar un
  dato de servidor en un store de Zustand).

**Non-Goals:**
- Ninguna pantalla de negocio funcional ni llamada real a la API (ver proposal.md).
- Definición final de la paleta de marca — este scaffold define la **estructura** del tema
  (tokens de color semánticos: primary/secondary/error/surface, no valores hex finales de marca)
  para que cambiarla después sea un cambio de un archivo, no una reescritura.
- Soporte offline / sincronización — TanStack Query se configura con reintento y cache, no con
  persistencia offline-first (fuera de alcance hasta que se pida explícitamente).

## Decisions

### D1 — Expo managed workflow
Confirmado con el usuario. Alternativa considerada: React Native CLI (bare) — descartada porque no
hay ningún requisito conocido todavía que necesite un módulo nativo fuera de lo que Expo SDK ya
cubre (cámara para comprobante de pago vía `expo-image-picker`, push vía `expo-notifications`,
almacenamiento seguro de tokens vía `expo-secure-store`). Si aparece esa necesidad más adelante,
Expo permite un "prebuild" hacia bare sin reescribir la app.

### D2 — Estructura de carpetas por dominio, espejo de los módulos del backend
```
src/
  identity/        -> pantallas de auth, hooks de sesión
  players/
  courts/
  bookings/
  matches/
  invitations/
  teams/
  tournaments/
  subscriptions/
  notifications/
  shared/          -> componentes UI reutilizables, tema, cliente HTTP, navegación raíz
```
Mismo criterio que ya usa el backend (paquete por dominio, sin acceso cruzado directo) traducido a
carpetas — facilita que un change de frontend para una capability (p. ej. `add-identity-auth`) sepa
exactamente dónde aterrizar su código, y mantiene la trazabilidad change-id ↔ carpeta.

### D3 — Zustand para sesión, TanStack Query para todo lo demás; el punto de integración exacto
El store de Zustand (`shared/session/sessionStore.ts`) guarda **solo** `accessToken`,
`refreshToken`, `usuarioId`, `rol` — nada que el backend pueda devolver por una llamada GET. El
cliente HTTP (`shared/api/httpClient.ts`, una función `fetch` envuelta) lee el `accessToken` del
store en cada request y, ante un `401`, intenta un refresh (`POST /auth/refresh`, ver contrato ya
archivado en backend) una única vez antes de reintentar la request original; si el refresh también
falla, limpia el store y la navegación redirige al stack de auth (`shared/session/onAuthExpired`
callback, para no crear una dependencia circular entre el cliente HTTP y React Navigation).
TanStack Query usa ese mismo `httpClient` como `queryFn`/`mutationFn` base — es el único punto de
integración entre "estado del servidor" y "estado de sesión": todo lo demás (loading/error/retry) lo
resuelve TanStack Query solo, sin lógica manual repetida por pantalla.

### D4 — Tema de React Native Paper con tokens semánticos, no hex directos en componentes
`shared/theme/theme.ts` exporta un `MD3Theme` de Paper con paleta generada a partir de un color
semilla único (vía `react-native-paper`'s `configureFonts`/`MD3LightTheme`/`MD3DarkTheme`), más un
mapa de espaciado/tipografía reutilizable. Ningún componente de pantalla futuro debe usar un color
hex literal — siempre `theme.colors.*` — para que un cambio de marca a futuro sea un cambio de un
archivo. Modo claro/oscuro resuelto por `useColorScheme` de React Native desde el día uno (no
diferido), porque Paper ya lo soporta sin costo adicional y es parte de lo que hoy se espera de una
app "moderna".

### D5 — Token storage: `expo-secure-store`, nunca `AsyncStorage` plano
Los tokens JWT (access y refresh) son credenciales — se guardan en el keychain/keystore nativo vía
`expo-secure-store`, no en `AsyncStorage` (almacenamiento plano, legible por cualquier proceso con
acceso al filesystem de la app en un dispositivo comprometido). El resto del estado de Zustand
(no sensible) si necesita persistir usa `AsyncStorage` a través del middleware `persist` de Zustand;
los tokens se excluyen explícitamente de ese `persist` y se leen/escriben aparte contra
`expo-secure-store`.

## Risks / Trade-offs

- **[Riesgo] Expo managed limita módulos nativos no soportados** → aceptado (ver D1); mitigable con
  un "prebuild" a bare si surge la necesidad, sin reescribir la app.
- **[Trade-off] Paleta de marca no definida todavía** (ver Non-Goals) → aceptado: el tema con tokens
  semánticos (D4) hace que definirla después sea barato.
- **[Riesgo] Ningún componente de negocio real todavía** → aceptado, es la naturaleza de un
  scaffold; el placeholder de navegación (tabs vacíos) sirve como prueba de que la estructura
  funciona antes de invertir en la primera capability real.
