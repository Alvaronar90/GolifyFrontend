## 1. Tipos y API de `attendance`

- [x] 1.1 Crear `src/attendance/api/types.ts`: `EstadoFinalAsistencia = 'PENDIENTE' | 'ASISTIO' | 'NO_ASISTIO' | 'DISCREPANCIA_NO_CONFIRMADO'`, `AttendanceRecord { usuarioId, confirmadoJugador: boolean | null, confirmadoOrganizador: boolean | null, estadoFinal: EstadoFinalAsistencia }`, `MatchAttendance { encuentroId, registros: AttendanceRecord[] }`, `ConfirmSelfRequest { asistio: boolean }`, `ConfirmOrganizerRequest { registros: { usuarioId: string; asistio: boolean }[] }`, `ConfirmOrganizerResponse { actualizados: string[]; conflictos: string[] }`, `AttendanceRating { usuarioId, totalConvocatorias, totalAsistencias, totalDiscrepancias, porcentajeAsistencia }`
- [x] 1.2 Crear `src/attendance/api/attendanceApi.ts`: `obtenerAsistenciaEncuentro(encuentroId)` (`GET /matches/{encuentroId}/attendance`), `confirmarAsistenciaPropia(encuentroId, datos)` (`POST /matches/{encuentroId}/attendance/self`), `confirmarAsistenciaOrganizador(encuentroId, datos)` (`POST /matches/{encuentroId}/attendance/organizer`), `obtenerCalificacionAsistencia(usuarioId)` (`GET /attendance/players/{usuarioId}`)

## 2. Hooks

- [x] 2.1 `useMatchAttendance(encuentroId)` — `useQuery`, key `['matches', encuentroId, 'attendance']` (D1 de design.md)
- [x] 2.2 `useConfirmOwnAttendance(encuentroId)` — `useMutation`, invalida `['matches', encuentroId, 'attendance']` al éxito
- [x] 2.3 `useConfirmOrganizerAttendance(encuentroId)` — `useMutation`, invalida `['matches', encuentroId, 'attendance']` al éxito
- [x] 2.4 `useAttendanceRating(usuarioId)` — `useQuery`, key `['attendance', 'rating', usuarioId]` (sin manejo de 404, el backend nunca lo devuelve — D3 de design.md)

## 3. Detalle del encuentro: confirmación propia y checklist del organizador

- [x] 3.1 En `MatchDetailScreen`, cuando `encuentro.estado === 'REALIZADO'`, mostrar una sección de asistencia usando `useMatchAttendance`
- [x] 3.2 Participante no organizador sin confirmar y dentro de ventana: acción "Confirmé mi asistencia" / "No asistí" conectada a `useConfirmOwnAttendance`; ya confirmado o cerrado: mostrar el estado de solo lectura, sin la acción (D2 de design.md — el organizador no ve esta sección, usa el checklist)
- [x] 3.3 `409` al confirmar (ya confirmado o fuera de ventana) como mensaje específico; error de red con reintento
- [x] 3.4 Organizador: checklist con un renglón por participante (incluido él mismo), toggles locales "Asistió"/"No asistió" acumulados en estado de componente, filas ya cerradas o ya confirmadas por el organizador de solo lectura (D3 de design.md)
- [x] 3.5 Botón "Guardar asistencia" del checklist conectado a `useConfirmOrganizerAttendance`, enviando solo las filas con un valor seleccionado; al éxito, mostrar inline los `usuarioId` que vinieron en `conflictos` como "no se pudo confirmar"
- [x] 3.6 Mostrar el estado de cada participante (`PENDIENTE`/`ASISTIO`/`NO_ASISTIO`/`DISCREPANCIA_NO_CONFIRMADO`) de forma distinguible en la lista de participantes existente; error de red al consultar la asistencia con reintento

## 4. Calificación de asistencia en el perfil público

- [x] 4.1 En `PlayerProfileScreen`, agregar una sección de calificación de asistencia usando `useAttendanceRating(usuarioId)`, independiente del resto del perfil (D3 de design.md — no bloquea si falla)
- [x] 4.2 Mostrar `porcentajeAsistencia` junto a `totalConvocatorias`/`totalAsistencias`/`totalDiscrepancias`; sin historial (contadores en 0) se muestra igual, no como vacío ni error
- [x] 4.3 Error de red en esa sección con opción de reintentar, sin afectar el resto del perfil

## 5. Navegación e índice del módulo

- [x] 5.1 Crear `src/attendance/index.ts` exportando lo que corresponda del módulo (sin pantallas propias — todo se integra en `matches`/`players` existentes)

## 6. Tests

- [x] 6.1 Tests de `MatchDetailScreen` (extensión): sección de asistencia visible solo si `REALIZADO`; confirmación propia exitosa, ya confirmado no muestra la acción, 409, error de red; checklist del organizador confirma varios, reenvío parcial muestra conflictos, error de red sin perder selecciones; estados mixtos distinguibles
- [x] 6.2 Tests de `PlayerProfileScreen` (extensión): jugador con historial muestra porcentaje y contadores, jugador sin historial muestra 0% sin error, error de red en la sección de asistencia no bloquea el resto del perfil
- [x] 6.3 `npx tsc --noEmit`, `npm run lint`, `npm test` en verde
