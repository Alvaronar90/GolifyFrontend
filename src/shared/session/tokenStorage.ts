import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

interface TokenStorage {
  getItemAsync: (key: string) => Promise<string | null>;
  setItemAsync: (key: string, value: string) => Promise<void>;
  deleteItemAsync: (key: string) => Promise<void>;
}

/**
 * Fallback SOLO para probar en navegador mientras Expo Go no soporta el SDK actual —
 * `expo-secure-store` no tiene implementación real en web (su build `.web.js` es un stub vacío).
 * `localStorage` no está cifrado ni protegido contra XSS, así que esto NO es apto para producción;
 * en Android/iOS (Platform.OS !== 'web') se sigue usando expo-secure-store sin ningún cambio.
 */
const almacenamientoWeb: TokenStorage = {
  getItemAsync: async (key) => (typeof window === 'undefined' ? null : window.localStorage.getItem(key)),
  setItemAsync: async (key, value) => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(key, value);
    }
  },
  deleteItemAsync: async (key) => {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(key);
    }
  },
};

const tokenStorage: TokenStorage = Platform.OS === 'web' ? almacenamientoWeb : SecureStore;

export default tokenStorage;
