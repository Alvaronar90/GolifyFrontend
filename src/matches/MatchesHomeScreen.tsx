import { useSessionStore } from '../shared/session/sessionStore';
import { MyMatchesScreen } from './MyMatchesScreen';
import { MatchesSearchScreen } from './MatchesSearchScreen';

/** Bifurca la tab "Encuentros" por rol (mismo patrón que TeamsHomeScreen) — `JUGADOR_BASICO` ya no
 * puede crear encuentros (contrato de `encuentros-configuracion-avanzada`: `POST /matches` exige
 * `DUENO_CANCHA` o `JUGADOR_PREMIUM`) y ve directamente "mis encuentros"; cualquier otro rol ve la
 * búsqueda pública de siempre. */
export function MatchesHomeScreen() {
  const rol = useSessionStore((state) => state.sesion?.rol);

  return rol === 'JUGADOR_BASICO' ? <MyMatchesScreen /> : <MatchesSearchScreen />;
}
