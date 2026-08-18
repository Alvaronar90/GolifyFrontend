import * as SecureStore from 'expo-secure-store';
import { create } from 'zustand';

const ACCESS_TOKEN_KEY = 'golify.accessToken';
const REFRESH_TOKEN_KEY = 'golify.refreshToken';

/** Roles emitidos por identity.domain.Rol en el backend. */
export type Rol = 'JUGADOR_BASICO' | 'JUGADOR_PREMIUM' | 'DUENO_CANCHA' | 'ADMIN';

interface Sesion {
  accessToken: string;
  refreshToken: string;
  usuarioId: string;
  rol: Rol;
}

interface SessionState {
  sesion: Sesion | null;
  /** false hasta que `hidratar()` termina de leer expo-secure-store en el arranque de la app. */
  hidratada: boolean;
  setSesion: (sesion: Sesion) => Promise<void>;
  limpiarSesion: () => Promise<void>;
  hidratar: () => Promise<void>;
}

/**
 * Store de sesión (design.md D3/D5 de scaffold-frontend-project): solo datos que no vienen de un
 * GET al backend (tokens, usuarioId/rol leídos del propio JWT). Los tokens SIEMPRE se persisten en
 * expo-secure-store (keychain/keystore nativo), nunca en AsyncStorage plano.
 */
export const useSessionStore = create<SessionState>((set) => ({
  sesion: null,
  hidratada: false,

  setSesion: async (sesion) => {
    await SecureStore.setItemAsync(ACCESS_TOKEN_KEY, sesion.accessToken);
    await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, sesion.refreshToken);
    set({ sesion });
  },

  limpiarSesion: async () => {
    await SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY);
    await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
    set({ sesion: null });
  },

  hidratar: async () => {
    const [accessToken, refreshToken] = await Promise.all([
      SecureStore.getItemAsync(ACCESS_TOKEN_KEY),
      SecureStore.getItemAsync(REFRESH_TOKEN_KEY),
    ]);
    if (accessToken && refreshToken) {
      const { decodeJwt } = await import('../api/jwt');
      try {
        const claims = decodeJwt(accessToken);
        set({
          sesion: { accessToken, refreshToken, usuarioId: claims.sub, rol: claims.rol as Rol },
          hidratada: true,
        });
        return;
      } catch {
        // Token corrupto o ilegible: se descarta y se trata como "sin sesión".
      }
    }
    set({ hidratada: true });
  },
}));
