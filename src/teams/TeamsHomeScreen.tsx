import { useSessionStore } from '../shared/session/sessionStore';
import { MyTeamsScreen } from './MyTeamsScreen';
import { TeamsSearchScreen } from './TeamsSearchScreen';

/** Bifurca la tab "Equipos" por rol (mismo patrón que CourtsHomeScreen) — `JUGADOR_BASICO` pierde
 * acceso a la búsqueda pública (contrato de `equipos-invitacion-escudo`: `GET /teams` responde 403
 * para ese rol) y ve directamente "mis equipos"; cualquier otro rol ve la búsqueda de siempre. */
export function TeamsHomeScreen() {
  const rol = useSessionStore((state) => state.sesion?.rol);

  return rol === 'JUGADOR_BASICO' ? <MyTeamsScreen /> : <TeamsSearchScreen />;
}
