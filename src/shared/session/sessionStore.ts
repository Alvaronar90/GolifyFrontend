import { Platform } from 'react-native';
import { create } from 'zustand';

import { decodeJwt } from '../api/jwt';
import { registrarDispositivo } from '../../notifications/api/notificationsApi';
import { obtenerTokenDispositivo } from '../../notifications/deviceRegistration';
import tokenStorage from './tokenStorage';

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
  /** Token de push del dispositivo ya registrado en el backend durante esta sesión, si se pudo
   * obtener uno (D2 de add-notifications-core) — no se persiste, se re-obtiene en cada arranque. */
  dispositivoToken: string | null;
  /** Señal transitoria (design.md D3/D4 de integrate-registration-player-onboarding): `true` solo
   * cuando esta sesión se creó recién vía el registro combinado, nunca vía `hidratar()` ni un login
   * manual. En memoria, nunca persistida — un cierre/reapertura de la app nunca debe reactivarla.
   * `MainTabs` la espía (sin limpiarla) para decidir la tab inicial; `MyProfileScreen` la consume
   * (lee y limpia) para decidir si mostrar el modal de bienvenida. */
  bienvenidaPendiente: boolean;
  setSesion: (tokens: Tokens) => Promise<void>;
  actualizarPerfil: (perfil: { email: string; estado: string }) => void;
  setDispositivoToken: (token: string | null) => void;
  setBienvenidaPendiente: (valor: boolean) => void;
  /** Best-effort (D2 de add-notifications-core) — nunca lanza, ver registrarDispositivoSiEsPosible. */
  registrarDispositivoActual: () => Promise<void>;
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
 * Best-effort (D2 de add-notifications-core): obtiene un token de push si es posible y lo registra
 * en el backend, guardándolo en el store para que `useLogout` sepa qué dar de baja. Cualquier fallo
 * se ignora en silencio — nunca debe bloquear el arranque de la app ni el login.
 */
async function registrarDispositivoSiEsPosible(setDispositivoToken: (token: string | null) => void) {
  try {
    const token = await obtenerTokenDispositivo();
    if (!token) {
      return;
    }
    await registrarDispositivo({ token, plataforma: Platform.OS === 'ios' ? 'IOS' : 'ANDROID' });
    setDispositivoToken(token);
  } catch {
    // Ignorado deliberadamente: el registro de dispositivo nunca debe bloquear sesión/login.
  }
}

/**
 * Store de sesión (design.md D3/D5 de scaffold-frontend-project, D2 de add-identity-auth): tokens
 * y claims del JWT (usuarioId/rol) de un lado, `email`/`estado` del otro — estos últimos solo
 * vienen de `GET /me`, nunca se persisten (no son secretos y podrían quedar desactualizados; se
 * vuelven a pedir cada vez que la app hidrata). Los tokens SIEMPRE se persisten en
 * expo-secure-store (keychain/keystore nativo) en Android/iOS, nunca en AsyncStorage plano — en
 * web usan un fallback de solo-pruebas en `localStorage` (ver tokenStorage.ts), ya que
 * expo-secure-store no tiene implementación real en esa plataforma.
 */
export const useSessionStore = create<SessionState>((set, get) => ({
  sesion: null,
  hidratada: false,
  dispositivoToken: null,
  bienvenidaPendiente: false,

  setSesion: async (tokens) => {
    await tokenStorage.setItemAsync(ACCESS_TOKEN_KEY, tokens.accessToken);
    await tokenStorage.setItemAsync(REFRESH_TOKEN_KEY, tokens.refreshToken);
    set({ sesion: sesionDeTokens(tokens, get().sesion) });
  },

  actualizarPerfil: (perfil) => {
    const sesionActual = get().sesion;
    if (!sesionActual) {
      return;
    }
    set({ sesion: { ...sesionActual, ...perfil } });
  },

  setDispositivoToken: (token) => set({ dispositivoToken: token }),

  setBienvenidaPendiente: (valor) => set({ bienvenidaPendiente: valor }),

  registrarDispositivoActual: () => registrarDispositivoSiEsPosible((token) => set({ dispositivoToken: token })),

  limpiarSesion: async () => {
    await tokenStorage.deleteItemAsync(ACCESS_TOKEN_KEY);
    await tokenStorage.deleteItemAsync(REFRESH_TOKEN_KEY);
    set({ sesion: null, dispositivoToken: null, bienvenidaPendiente: false });
  },

  hidratar: async () => {
    const [accessToken, refreshToken] = await Promise.all([
      tokenStorage.getItemAsync(ACCESS_TOKEN_KEY),
      tokenStorage.getItemAsync(REFRESH_TOKEN_KEY),
    ]);
    if (accessToken && refreshToken) {
      try {
        set({ sesion: sesionDeTokens({ accessToken, refreshToken }, null), hidratada: true });
        void get().registrarDispositivoActual();
        return;
      } catch {
        // Token corrupto o ilegible: se descarta y se trata como "sin sesión".
      }
    }
    set({ hidratada: true });
  },
}));
