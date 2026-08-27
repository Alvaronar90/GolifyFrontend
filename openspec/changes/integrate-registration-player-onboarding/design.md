## Context

Ver `proposal.md` - Why y "Contrato de Backend consumido". Estado actual verificado contra código:

- `RegistroScreen` (`src/identity/RegistroScreen.tsx`): formulario `react-hook-form` con
  email/password/fechaNacimiento/rol. `onSubmit` ya encadena
  `registro.mutateAsync(...)` → `login.mutateAsync({ email, password })` (auto-login), con errores
  de ambos pasos leídos vía `registro.error ?? login.error` y mostrados inline con
  `mensajeDeError()` (caso especial `409` → "email ya registrado"). Ambos mutations son de
  TanStack Query.
- `useLogin()` (`src/identity/hooks/useLogin.ts`): en `onSuccess` llama
  `await setSesion(tokens)` (persiste tokens, deriva `usuarioId`/`rol` del JWT) y
  `registrarDispositivoActual()`. `setSesion` dispara el re-render de `RootNavigator` que decide
  `AuthStack` vs `MainTabs` — no hay una llamada explícita a `navigation.navigate` tras un registro
  o login exitoso hoy; la navegación al shell principal ocurre por el cambio de `sesion` en el
  store, renderizado condicional en `RootNavigator`.
- `players` (`src/players/api/`): `actualizarMiPerfil()` llama `PUT /players/me`. Tipos actuales en
  `types.ts`: `UpdatePlayerRequest { nombre: string; ciudad?: string; departamento?: string;
  nivelPreferido?: NivelPreferido }`, `PlayerProfile { ...; ciudad: string | null; departamento:
  string | null; ... }`. Hook `useUpdatePlayerMe()` invalida `['players','me']` en éxito.
- `MyProfileScreen` (`src/players/MyProfileScreen.tsx`): formulario RHF con
  nombre/ciudad/departamento/nivelPreferido (`AppTextField` + `SegmentedButtons`), hidratado desde
  `usePlayerMe()` vía `reset()` guardado por un ref para no resetear en cada refetch. Ya tiene un
  banner "completa tu perfil" que se muestra cuando `!perfil?.nombre` — este banner sigue
  cumpliendo su función si el tercer paso del registro (`PUT /players/me`) falla, sin necesidad de
  una superficie de error nueva.
- `sessionStore` (Zustand, `src/shared/session/sessionStore.ts`): `Sesion { accessToken,
  refreshToken, usuarioId, rol, email, estado }`. `hidratar()` solo se ejecuta una vez al abrir la
  app (mount de `RootNavigator`), nunca en cada login.
- `MainTabs` (`src/shared/navigation/MainTabs.tsx`): `Tab.Navigator` sin `initialRouteName`
  explícito → por orden de declaración, la tab inicial por defecto es "Canchas". Se remonta por
  completo cada vez que `sesion` pasa de `null` a no-`null` (render condicional en
  `RootNavigator`, no navegación imperativa), lo cual permite leer un flag "de una sola vez" en su
  primer render vía `useState(() => ...)`.
- `shared/components/`: no existe ningún wrapper de modal/diálogo. `react-native-paper` (`^5.15.3`)
  ya es dependencia y expone `Portal`/`Dialog`/`Menu`, pero nada los importa hoy.
- No existe `src/locations/` ni ningún consumidor de `GET /locations/departments`
  /`GET /locations/departments/{id}/municipalities` — se construye desde cero. La spec `locations`
  del backend (`F:\Golify\BackendGolify\openspec\specs\locations\spec.md`) ya asigna
  explícitamente estos requirements de UI al frontend: select de departamento reutilizable, y al
  elegir departamento, cargar municipios limpiando la selección previa. Response shape confirmado:
  `{ id: number, codigo: string, descripcion: string }` para cada departamento/municipio, sin
  paginación (~33 departamentos), ordenados alfabéticamente por `descripcion` (orden ya lo da el
  backend, el frontend no reordena).

## Goals / Non-Goals

**Goals:**
- Registro combinado: nombre + género de juego + ubicación capturados en el mismo formulario que
  hoy solo pide email/password/fechaNacimiento/rol, sin agregar un paso de login manual adicional.
- Componente/hook de ubicación encadenada reutilizable entre `RegistroScreen` y
  `MyProfileScreen`, no duplicado.
- Modal de bienvenida mostrado exactamente una vez por registro, con la tab "Perfil" ya activa
  cuando aparece.
- `MyProfileScreen` migrado al nuevo contrato sin romper el flujo de edición ya existente
  (nombre/nivel siguen editables igual que hoy).

**Non-Goals:**
- No se agrega búsqueda/filtro de texto dentro de los selects de departamento/municipio en esta
  iteración — son listas desplegables simples (ver Riesgos).
- No se cachea el catálogo de ubicación más allá del cache por defecto de TanStack Query (sin
  `AsyncStorage`/persistencia offline del catálogo).
- No se construye un sistema de modales genérico — `AppModal` es un wrapper mínimo sobre
  `Portal`/`Dialog`, con la única variante que este flujo necesita.
- No se toca `CatalogoGeografico` de `courts` (fuera de alcance, igual que en el backend).
- No se añade ninguna dependencia nueva — todo se construye sobre `react-native-paper` y
  `react-hook-form`, ya presentes.

## Decisions

**D1 — Género de juego: mismo modelo ortogonal que el backend (`generoBase` + `juegaMixto`), no
un array de opciones.**
El formulario mantiene un campo RHF `generoBase: 'MASCULINO' | 'FEMENINO' | null` respaldado por
dos `Checkbox.Item` (Paper) que se comportan como radio: tocar uno lo asigna como valor único del
campo (lo que automáticamente "desmarca" el otro, porque comparten el mismo campo — sin lógica de
exclusión ad hoc), tocar el ya seleccionado lo vuelve a `null`. `juegaMixto: boolean` es un
`Checkbox.Item` totalmente independiente, propio campo RHF. Mismo componente reutilizado en
`RegistroScreen` y `MyProfileScreen` (p. ej. `src/players/components/SelectorGeneroJuego.tsx`,
recibe `value`/`onChange` como cualquier campo controlado de RHF).
*Alternativa descartada:* un array `string[]` de géneros con validación de exclusión en el
`onChange` — más código y una invariante que hay que mantener a mano; el campo nullable ya hace
la exclusión estructuralmente imposible, igual que en el backend.

**D2 — Selects de ubicación con `Menu` de Paper, no un segundo `Dialog`.**
`UbicacionSelect` (`src/locations/components/UbicacionSelect.tsx`) usa `Menu` anclado a un
`TextInput` de solo-lectura (mismo patrón visual que `AppTextField`, pero abre un menú desplegable
en vez de teclado) para departamento y, encadenado, para municipio. Se prefiere `Menu` sobre
reutilizar `AppModal`/`Dialog` para esto porque: (a) es el patrón estándar de Paper para
"seleccionar una opción de una lista corta", (b) evita acoplar el nuevo `AppModal` (pensado para
la bienvenida) a un segundo caso de uso con necesidades distintas (lista scrolleable vs. contenido
estático), manteniendo cada componente enfocado en lo que su primer consumidor necesita.
*Alternativa descartada:* `Dialog` con lista scrolleable — funciona igual de bien, pero reutilizar
el mismo `AppModal` para dos propósitos (bienvenida estática vs. selector con estado
cargando/error) le agrega props condicionales que ninguno de los dos casos necesita solo.

**D3 — Momento exacto en que se marca `bienvenidaPendiente`: inmediatamente después de
`registro.mutateAsync`, antes de `login.mutateAsync`.**
`setSesion` (dentro de `useLogin().onSuccess`) es lo que dispara el swap de `AuthStack` a
`MainTabs` en `RootNavigator`. Si el flag se marcara después del login o después del tercer paso
(`PUT /players/me`), existiría una ventana de carrera donde `MainTabs` ya se montó (porque
`sesion` ya es verdad) pero el flag todavía no estaba en `true`, y el `useState(() => ...)` que
decide la tab inicial de `MainTabs` lo leería como `false`. Marcarlo justo después de un registro
exitoso (antes de que el login dispare el swap) elimina la carrera: el flag ya es `true` para
cuando `MainTabs` se monta, sin importar cuánto tarde el tercer paso (que puede seguir en curso o
incluso fallar después).

**D4 — El flag se lee dos veces con propósitos distintos, sin compartir el mismo "consumo".**
`sessionStore` gana `bienvenidaPendiente: boolean` + `setBienvenidaPendiente(v: boolean): void`.
`MainTabs` lo **espía** (lee una vez vía `useState(() => useSessionStore.getState().bienvenidaPendiente ? 'Perfil' : 'Canchas')`)
para decidir `initialRouteName`, sin limpiarlo. `MyProfileScreen` (montada como pantalla inicial
del stack de la tab "Perfil") lo **consume** (lee y llama `setBienvenidaPendiente(false)` en un
`useEffect` al montar) para decidir si mostrar `AppModal`. Como ambas lecturas ocurren en el mismo
ciclo de montaje inicial de `MainTabs` → `ProfileStack` → `MyProfileScreen`, no hay ventana donde
una vea `true` y la otra ya lo vea `false`. Limpiarlo en `MyProfileScreen` (no en `MainTabs`)
garantiza que un remount posterior de `MainTabs` sin un registro de por medio (p. ej. no debería
ocurrir en este flujo, pero deja la invariante clara) no vuelva a mostrar el modal.

**D5 — El modal de bienvenida se muestra independientemente del resultado del tercer paso
(`PUT /players/me`).**
La bienvenida comunica "tu cuenta ya existe", no "tu perfil se guardó" — si el tercer paso falla,
el banner "completa tu perfil" que `MyProfileScreen` ya muestra hoy (`!perfil?.nombre`) es
suficiente para comunicar que falta completar datos, sin agregar un segundo mensaje de error en
`RegistroScreen`. El error del tercer paso se atrapa y se descarta silenciosamente (no participa
de `mensajeDeError()`, que sigue reflejando solo errores de `registro`/`login` que sí deben
bloquear el reintento del formulario).

**D6 — `AppModal` es un wrapper delgado, sin lógica de contenido.**
`shared/components/AppModal.tsx` expone `{ visible, onDismiss, children }` sobre
`Portal` + `Dialog` de Paper, con el estilo (padding, `spacing` tokens) ya usado en el resto del
Design System. El contenido de la bienvenida (texto, botón "Entendido") se escribe directo en
`MyProfileScreen` como children de `AppModal`, sin crear un componente `BienvenidaModal`
intermedio — es contenido de un único lugar de uso, y envolverlo en otro componente no elimina
duplicación real (D8 del backend: minimizar over-engineering).

## Risks / Trade-offs

- [Riesgo] Algunos departamentos de Colombia tienen 40+ municipios; un `Menu` sin búsqueda puede
  ser incómodo de recorrer para esos casos. Mitigación: aceptado por ahora (Non-Goal explícito);
  si resulta un problema real en uso, agregar un campo de filtro de texto dentro del `Menu` es un
  cambio de implementación local a `UbicacionSelect`, no requiere tocar el contrato ni la spec.
- [Riesgo] El tercer paso (`PUT /players/me`) puede resolver *después* de que `MyProfileScreen` ya
  se montó y ejecutó su `GET /players/me` inicial, mostrando brevemente el perfil vacío antes de
  que la invalidación de `useUpdatePlayerMe()` refresque la query. Mitigación: aceptado — es el
  mismo comportamiento de carga/actualización que ya maneja `usePlayerMe()`/`useUpdatePlayerMe()`
  hoy para cualquier edición, no es un caso nuevo.
- [Riesgo] `UpdatePlayerRequest`/`PlayerProfile` cambian de forma — **BREAKING** para cualquier
  código interno que todavía arme un `ciudad`/`departamento` string. Mitigación: `tasks.md` incluye
  actualizar todos los usos existentes (solo `MyProfileScreen` los usa hoy, según la exploración
  del código).

## Migration Plan

1. Backend (`integrate-registration-player-onboarding`, repo hermano) debe estar desplegado con el
   nuevo contrato de `PUT /players/me` antes de mergear este cambio — de lo contrario
   `UpdatePlayerRequest` con `generoBase`/`departamentoId` sería rechazado o ignorado por un
   backend viejo.
2. Construir `src/locations/` (tipos, API client, hooks, `UbicacionSelect`) primero — es la única
   pieza sin dependencias hacia el resto del cambio.
3. Actualizar `src/players/api/types.ts` y `playersApi.ts` al nuevo contrato, luego
   `MyProfileScreen` (consumidor único hoy) para no dejar tipos desalineados con su consumidor.
4. Construir `AppModal`, el flag `bienvenidaPendiente` en `sessionStore`, y el `initialRouteName`
   condicional en `MainTabs`.
5. Reescribir `RegistroScreen` (nuevos campos + tercer paso encadenado + set del flag).
6. Sin rollback especial — cambio puramente de frontend sobre una plataforma pre-lanzamiento, sin
   usuarios reales afectados por una reversión de commit si hiciera falta.

## Open Questions

- ¿Vale la pena agregar un campo de búsqueda/filtro dentro del `Menu` de municipio para
  departamentos con muchos municipios? Diferible — no cambia el contrato del componente
  (`UbicacionSelect` sigue exponiendo `departamentoId`/`municipioId`), es una mejora de
  implementación que se puede agregar después sin tocar specs ni tareas ya definidas.
