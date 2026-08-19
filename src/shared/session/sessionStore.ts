import * as SecureStore from 'expo-secure-store';
import { create } from 'zustand';

import { decodeJwt } from '../api/jwt';

const ACCESS_TOKEN_KEY = 'golify.accessToken';
const REFRESH_TOKEN_KEY = 'golify.refreshToken';

/** Roles emitidos por identity.domain.Rol en el backend. */
export type Rol = 'JUGADOR_BASICO' | 'JUGADOR_PREMIUM' | 'DUENO_CANCHA' | 'ADMIN';

interface Tokens {
  accessToken: string;
  refreshToken: string;
}

interface Sesion extends Tokens {
  usuarioId: string;
  rol: Rol;
  /** null hasta que `GET /me` resuelve — no vienen del JWT (design.md D2 de add-identity-auth). */
  email: string | null;
  estado: string | null;
}

interface SessionState {
  sesion: Sesion | null;
  /** false hasta que `hidratar()` termina de leer expo-secure-store en el arranque de la app. */
  hidratada: boolean;
  setSesion: (tokens: Tokens) => Promise<void>;
  actualizarPerfil: (perfil: { email: string; estado: string }) => void;
  limpiarSesion: () => Promise<void>;
  hidratar: () => Promise<void>;
}

/**
 * Decodifica los tokens y arma la sesión, preservando `email`/`estado` ya conocidos cuando los
 * tokens siguen siendo del mismo usuario (p. ej. tras un refresh mid-sesión, que no debe borrar el
 * perfil que `GET /me` ya había completado).
 */
function sesionDeTokens(tokens: Tokens, anterior: Sesion | null): Sesion {
  const claims = decodeJwt(tokens.accessToken);
  const mismoUsuario = anterior?.usuarioId === claims.sub;
  return {
    ...tokens,
    usuarioId: claims.sub,
    rol: claims.rol as Rol,
    email: mismoUsuario ? anterior!.email : null,
    estado: mismoUsuario ? anterior!.estado : null,
  };
}

/**
 * Store de sesión (design.md D3/D5 de scaffold-frontend-project, D2 de add-identity-auth): tokens
 * y claims del JWT (usuarioId/rol) de un lado, `email`/`estado` del otro — estos últimos solo
 * vienen de `GET /me`, nunca se persisten (no son secretos y podrían quedar desactualizados; se
 * vuelven a pedir cada vez que la app hidrata). Los tokens SIEMPRE se persisten en
 * expo-secure-store (keychain/keystore nativo), nunca en AsyncStorage plano.
 */
export const useSessionStore = create<SessionState>((set, get) => ({
  sesion: null,
  hidratada: false,

  setSesion: async (tokens) => {
    await SecureStore.setItemAsync(ACCESS_TOKEN_KEY, tokens.accessToken);
    await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, tokens.refreshToken);
    set({ sesion: sesionDeTokens(tokens, get().sesion) });
  },

  actualizarPerfil: (perfil) => {
    const sesionActual = get().sesion;
    if (!sesionActual) {
      return;
    }
    set({ sesion: { ...sesionActual, ...perfil } });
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
      try {
        set({ sesion: sesionDeTokens({ accessToken, refreshToken }, null), hidratada: true });
        return;
      } catch {
        // Token corrupto o ilegible: se descarta y se trata como "sin sesión".
      }
    }
    set({ hidratada: true });
  },
}));
