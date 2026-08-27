## Why

Hoy el registro (`RegistroScreen`) solo pide email/contraseña/fecha de nacimiento/rol y hace
auto-login, pero el perfil de jugador (`PUT /players/me`: nombre, ubicación, género de juego)
queda como un paso separado y opcional en "Mi perfil" que el usuario puede posponer
indefinidamente. El backend ya implementó y archivó el contrato para que el cliente pueda
encadenar un tercer paso (`PUT /players/me`) justo después del auto-login existente, de forma que
un usuario nuevo termine el registro con su perfil básico ya completo, sin login manual adicional.
Este change ejecuta esa integración en el frontend.

## Contrato de Backend consumido

Change-id hermano en backend: `integrate-registration-player-onboarding`
(`F:\Golify\BackendGolify\openspec\changes\integrate-registration-player-onboarding\design.md`,
sección "Contrato de API").

- `PUT /players/me` (players) — MODIFICADO, **BREAKING** sobre el contrato actual:
  - Request: `{ nombre: string (requerido), generoBase?: "MASCULINO" | "FEMENINO" | null, juegaMixto?: boolean, departamentoId?: number | null, municipioId?: number | null, nivelPreferido?: "PRINCIPIANTE" | "INTERMEDIO" | "AVANZADO" | null, fotoUrl?: string | null }`.
    Ya no acepta `ciudad`/`departamento` como string.
  - Response 200 (mismo shape en `GET /players/me`, `GET /players/{usuarioId}`): agrega
    `generoBase`, `juegaMixto`, `departamentoId`, `departamentoNombre`, `municipioId`,
    `municipioNombre`; elimina `ciudad`/`departamento` string.
  - Errores 400: falta `nombre`; `departamentoId` no existe; `municipioId` no existe o no
    pertenece al `departamentoId` enviado; `municipioId` sin `departamentoId`. Ningún campo nuevo
    de género/ubicación es obligatorio a nivel de este endpoint — la obligatoriedad en el registro
    es una regla de UX del formulario nuevo, no del endpoint genérico.
- `GET /locations/departments`, `GET /locations/departments/{id}/municipalities` — SIN CAMBIOS,
  ya existían (capability `add-locations-catalog`, ya archivada en backend), primer consumo real
  desde este repo.
- `POST /auth/register`, `POST /auth/login` (identity) — SIN CAMBIOS. Se siguen encadenando tal
  cual ya lo hace `RegistroScreen` hoy (auto-login); este change solo agrega el tercer paso
  (`PUT /players/me`) después del login.

## What Changes

- `RegistroScreen` pasa a pedir, en el mismo formulario: email, contraseña, fecha de nacimiento,
  rol (sin cambios) + **nombre**, **género de juego** (checkboxes Masculino/Femenino con exclusión
  mutua entre sí + Mixto independiente, mapeados a `generoBase`/`juegaMixto`) + **departamento →
  municipio** (selects encadenados). **Sin campo de nivel de jugador** — nunca formó parte del
  registro.
- El envío del formulario encadena `POST /auth/register` → `POST /auth/login` (patrón ya
  existente) → **nuevo** `PUT /players/me` con los datos de nombre/género/ubicación recién
  capturados.
- Nuevo módulo `src/locations/` (cliente API + hook de selects encadenados
  departamento→municipio), consumido tanto por `RegistroScreen` como por `MyProfileScreen`.
- Nuevo componente `shared/components/AppModal.tsx` (wrapper mínimo sobre `Portal`/`Dialog` de
  `react-native-paper`) — hoy no existe ningún modal reutilizable en el proyecto. Se usa para un
  modal de bienvenida mostrado una sola vez tras completar el registro combinado.
- Tras cerrar el modal de bienvenida, la app redirige forzosamente a la tab "Perfil" aunque la tab
  inicial por defecto de `MainTabs` sea "Canchas" — vía una señal transitoria en memoria en
  `sessionStore` (no persistida), leída una sola vez y limpiada de inmediato, para no repetir la
  bienvenida en una sesión restaurada (`hidratar()`) ni en un login normal.
- `MyProfileScreen` se actualiza al nuevo contrato de `PUT /players/me`: los campos de texto libre
  de ciudad/departamento se reemplazan por los mismos selects encadenados reutilizables del
  registro, se agregan los checkboxes de género. `nivelPreferido` **se mantiene** en esta pantalla
  sin cambios — solo se quita del formulario de registro.
- Los tipos `PlayerRequest`/`PlayerResponse` del frontend se actualizan al nuevo shape
  (**BREAKING** respecto al contrato actual que usan hoy).

## Capabilities

### New Capabilities
- `locations`: componente/hook reutilizable de selects encadenados departamento → municipio,
  consumiendo `GET /locations/departments` y `GET /locations/departments/{id}/municipalities`
  (backend ya expone estos endpoints — spec `locations` del backend ya asigna explícitamente estos
  requirements de UI al frontend). Primer consumo real desde este repo; usado tanto por el registro
  como por "Mi perfil".

### Modified Capabilities
- `identity`: el requirement "Registro de cuenta" cambia — el formulario agrega
  nombre/género de juego/ubicación, y el flujo de éxito encadena un tercer paso
  (`PUT /players/me`) antes de navegar, con modal de bienvenida y redirección forzada a la tab
  "Perfil".
- `players`: el requirement "Consulta y edición del propio perfil" cambia — `ciudad`/`departamento`
  de texto libre se reemplazan por selects encadenados departamento/municipio, se agrega género de
  juego; `nivelPreferido` sigue igual.

## Impact

- **Pantallas:** `RegistroScreen` (reescritura de formulario y flujo de envío), `MyProfileScreen`
  (nuevos campos, mismos selects reutilizables).
- **Nuevo módulo:** `src/locations/` (cliente API de `GET /locations/departments` y
  `GET /locations/departments/{id}/municipalities` + hook de selects encadenados).
- **Nuevo componente compartido:** `shared/components/AppModal.tsx`.
- **Estado de sesión:** `sessionStore` gana un flag transitorio en memoria
  (`bienvenidaPendiente` o equivalente), no persistido en `expo-secure-store`.
- **Navegación:** `MainTabs`/`RootNavigator` deben poder abrir en la tab "Perfil" cuando ese flag
  está presente, sin cambiar la tab inicial por defecto para el resto de los casos (login normal,
  sesión restaurada).
- **Tipos compartidos:** `UpdatePlayerRequest`/`PlayerProfile` (`src/players/api/types.ts`)
  cambian de forma (pierden `ciudad`/`departamento` string, ganan `generoBase`/`juegaMixto`/
  `departamentoId`/`departamentoNombre`/`municipioId`/`municipioNombre`) — **BREAKING** para
  cualquier otro consumidor interno de esos tipos.
- **Sin cambios** en `POST /auth/register`, `POST /auth/login`, ni en el módulo `courts`
  (`CatalogoGeografico` no se toca).
