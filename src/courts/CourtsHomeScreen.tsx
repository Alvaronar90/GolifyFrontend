import { useSessionStore } from '../shared/session/sessionStore';
import { CourtsSearchScreen } from './CourtsSearchScreen';
import { MyCourtsScreen } from './MyCourtsScreen';

/** Bifurca la tab "Canchas" por rol (D1 de design.md) — un dueño ve su panel de gestión, cualquier
 * otro rol ve la búsqueda de jugador. Es la pantalla inicial de CourtsStack, no dos rutas de tab. */
export function CourtsHomeScreen() {
  const rol = useSessionStore((state) => state.sesion?.rol);

  return rol === 'DUENO_CANCHA' ? <MyCourtsScreen /> : <CourtsSearchScreen />;
}
