## 1. Módulo `locations` (nuevo)

- [x] 1.1 Crear `src/locations/api/types.ts` con `Departamento { id: number; codigo: string; descripcion: string }` y `Municipio { id: number; codigo: string; descripcion: string }`.
- [x] 1.2 Crear `src/locations/api/locationsApi.ts` con `obtenerDepartamentos(): Promise<Departamento[]>` (`GET /locations/departments`) y `obtenerMunicipios(departamentoId: number): Promise<Municipio[]>` (`GET /locations/departments/{departamentoId}/municipalities`), usando `apiFetch` de `src/shared/api/httpClient.ts`.
- [x] 1.3 Crear `src/locations/hooks/useDepartamentos.ts` (`useQuery`, sin `enabled` condicional — el catálogo no depende de sesión más allá del JWT que ya adjunta `apiFetch`).
- [x] 1.4 Crear `src/locations/hooks/useMunicipios.ts` (`useQuery` parametrizado por `departamentoId`, `enabled: departamentoId != null`).
- [x] 1.5 Crear `src/locations/components/UbicacionSelect.tsx`: componente controlado (`value: { departamentoId: number | null; municipioId: number | null }`, `onChange`) con dos `Menu` de `react-native-paper` anclados a `TextInput` de solo lectura (mismo estilo visual que `AppTextField`), siguiendo D2/D4 de `design.md`. Cambiar el departamento limpia `municipioId` en el mismo `onChange`. Mostrar indicador de carga y error con reintento en cada select según los escenarios de `specs/locations/spec.md`.
- [x] 1.6 Tests de `UbicacionSelect.tsx` cubriendo los escenarios de `specs/locations/spec.md` (carga inicial, selección encadenada, limpieza de municipio al cambiar departamento, municipio deshabilitado sin departamento, errores de red en ambos selects).
- [x] 1.7 Barrel `src/locations/index.ts` exportando tipos, hooks y `UbicacionSelect`.

## 2. Contrato `players` actualizado

- [x] 2.1 Actualizar `src/players/api/types.ts`: `UpdatePlayerRequest` pasa a `{ nombre: string; generoBase?: 'MASCULINO' | 'FEMENINO' | null; juegaMixto?: boolean; departamentoId?: number | null; municipioId?: number | null; nivelPreferido?: NivelPreferido; fotoUrl?: string | null }`; `PlayerProfile` pasa a `{ usuarioId, nombre, generoBase, juegaMixto, departamentoId, departamentoNombre, municipioId, municipioNombre, nivelPreferido, fotoUrl, edad }`. Eliminar `ciudad`/`departamento` string de ambos.
- [x] 2.2 Verificar que `playersApi.ts` no necesita cambios más allá de los tipos (el `PUT` ya serializa el objeto tal cual).
- [x] 2.3 Crear `src/players/components/SelectorGeneroJuego.tsx`: campo controlado (`generoBase`, `juegaMixto`, `onChange` de cada uno) con dos `Checkbox.Item` mutuamente excluyentes para `generoBase` + un `Checkbox.Item` independiente para `juegaMixto` (D1 de `design.md`).
- [x] 2.4 Tests de `SelectorGeneroJuego.tsx`: exclusión mutua Masculino/Femenino, independencia de Mixto, deselección al tocar el ya marcado.

## 3. `MyProfileScreen` al nuevo contrato

- [x] 3.1 Reemplazar los `AppTextField` de `ciudad`/`departamento` por `UbicacionSelect` (campos RHF `departamentoId`/`municipioId`).
- [x] 3.2 Agregar `SelectorGeneroJuego` al formulario (campos RHF `generoBase`/`juegaMixto`).
- [x] 3.3 Actualizar la hidratación del formulario (`reset()` desde `usePlayerMe()`) para poblar los nuevos campos en vez de `ciudad`/`departamento`.
- [x] 3.4 Actualizar `onSubmit` para enviar el nuevo shape a `actualizar.mutateAsync(...)`, incluyendo `nivelPreferido` sin cambios.
- [x] 3.5 Actualizar `MyProfileScreen.test.tsx` a los nuevos campos/mocks de `locationsApi`/`playersApi`.
- [x] 3.6 Actualizar la pantalla de solo lectura de otro jugador (`PlayerProfileScreen` o equivalente, ver `usePlayerById`) para mostrar `departamentoNombre`/`municipioNombre`/género en vez de `ciudad`/`departamento`.

## 4. `AppModal` y señal de bienvenida

- [x] 4.1 Crear `src/shared/components/AppModal.tsx`: wrapper `{ visible, onDismiss, children }` sobre `Portal` + `Dialog` de `react-native-paper`, estilizado con los `spacing` tokens de `src/shared/theme/theme.ts` (D6 de `design.md`).
- [x] 4.2 Tests de `AppModal.tsx` (se muestra/oculta según `visible`, invoca `onDismiss`).
- [x] 4.3 Agregar a `sessionStore` (`src/shared/session/sessionStore.ts`): `bienvenidaPendiente: boolean` (inicial `false`, nunca persistido) y `setBienvenidaPendiente(v: boolean): void`.
- [x] 4.4 En `MainTabs.tsx`, leer `bienvenidaPendiente` una sola vez vía `useState(() => ...)` para fijar `initialRouteName` de `Tab.Navigator` en `'Perfil'` cuando es `true`, sin limpiarlo ahí (D4 de `design.md`).
- [x] 4.5 En `MyProfileScreen.tsx`, en un `useEffect` al montar: si `bienvenidaPendiente` es `true`, mostrar `AppModal` con el contenido de bienvenida y llamar `setBienvenidaPendiente(false)` inmediatamente.
- [x] 4.6 Tests de `MainTabs`/`MyProfileScreen` cubriendo los escenarios de "bienvenida" de `specs/identity/spec.md` (no se repite en sesión restaurada, no aparece en login manual).

## 5. `RegistroScreen` — formulario y flujo combinado

- [x] 5.1 Agregar campos RHF al formulario: `nombre` (requerido), `generoBase`/`juegaMixto` (vía `SelectorGeneroJuego`), `departamentoId`/`municipioId` (vía `UbicacionSelect`) — sin campo de nivel.
- [x] 5.2 Validación de cliente: `nombre` no vacío antes de enviar (mismo patrón que las reglas de email/password/fecha ya existentes).
- [x] 5.3 En `onSubmit`, inmediatamente después de que `registro.mutateAsync(...)` resuelve con éxito, llamar `useSessionStore.getState().setBienvenidaPendiente(true)` — **antes** de `login.mutateAsync(...)` (D3 de `design.md`, evita la carrera con el montaje de `MainTabs`).
- [x] 5.4 Encadenar `login.mutateAsync({ email, password })` (sin cambios respecto al flujo actual).
- [x] 5.5 Tras el login, llamar `actualizarPerfil.mutateAsync({ nombre, generoBase, juegaMixto, departamentoId, municipioId })` envuelto en `try/catch` que descarta el error silenciosamente (D5 de `design.md`) — no debe alimentar `mensajeDeError()`.
- [x] 5.6 Confirmar que no hace falta ninguna llamada explícita de navegación: el swap a `MainTabs` ya ocurre por el cambio de `sesion` en el store dentro de `useLogin().onSuccess`.
- [x] 5.7 Actualizar `RegistroScreen.test.tsx`: nuevos campos, exclusión mutua de género, limpieza de municipio al cambiar departamento, envío exitoso sin género/ubicación, fallo silencioso del tercer paso (registro y login igual se completan y no bloquean), `bienvenidaPendiente` se marca antes del login.

## 6. Verificación end-to-end

- [x] 6.1 Ejecutar la suite completa de tests (`identity`, `players`, `locations`, `shared/components`, `shared/navigation`) y confirmar que no quedan referencias rotas a `ciudad`/`departamento` string en ningún mock o snapshot.
- [ ] 6.2 Revisar manualmente en el simulador/dispositivo: registro completo (con y sin género/ubicación) → modal de bienvenida → tab "Perfil" activa → cerrar modal → datos visibles; editar ubicación/género desde "Mi perfil" ya autenticado; reabrir la app con sesión vigente y confirmar que el modal no reaparece.
- [ ] 6.3 Confirmar contra el backend desplegado (o su entorno de pruebas) que `PUT /players/me` con el nuevo shape responde 200 y que los errores 400 documentados (departamento/municipio inválido, municipio sin departamento) se reflejan como mensajes legibles si se fuerzan manualmente.
