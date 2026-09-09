import { useSessionStore } from '../shared/session/sessionStore';
import { CourtsAdminSearchScreen } from './CourtsAdminSearchScreen';
import { CourtsSearchScreen } from './CourtsSearchScreen';
import { MyCourtsScreen } from './MyCourtsScreen';

/** Bifurca la tab "Canchas" por rol (D1 de design.md) — un dueño ve su panel de gestión, un `ADMIN`
 * ve el buscador administrativo con activar/desactivar directo (movido acá desde "Perfil" — CU-02
 * de casosdeuso.md vive en la tab Canchas, no en Perfil), cualquier otro rol ve la búsqueda de
 * jugador. Es la pantalla inicial de CourtsStack, no dos rutas de tab. */
export function CourtsHomeScreen() {
  const rol = useSessionStore((state) => state.sesion?.rol);

  if (rol === 'DUENO_CANCHA') {
    return <MyCourtsScreen />;
  }
  if (rol === 'ADMIN') {
    return <CourtsAdminSearchScreen />;
  }
  return <CourtsSearchScreen />;
}
