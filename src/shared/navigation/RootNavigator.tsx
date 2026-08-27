import { NavigationContainer } from '@react-navigation/native';
import * as Linking from 'expo-linking';
import { useEffect } from 'react';

import { useMe } from '../../identity/hooks/useMe';
import { AuthStack } from '../../identity/AuthStack';
import { setOnAuthExpired } from '../api/httpClient';
import { ErrorState } from '../components/ErrorState';
import { LoadingState } from '../components/LoadingState';
import { useSessionStore } from '../session/sessionStore';
import { MainTabs } from './MainTabs';

/**
 * D2 de design.md (add-password-recovery-and-welcome-email): `Linking.createURL('/')` resuelve al
 * scheme correcto tanto en Expo Go (`exp://...`) como en un build standalone (`golify://...`), sin
 * lógica condicional por entorno. Solo mapea rutas de AuthStack — el deep link de recuperación de
 * contraseña únicamente tiene sentido sin sesión activa.
 */
const linking = {
  prefixes: [Linking.createURL('/')],
  config: {
    screens: {
      Login: 'login',
      Registro: 'registro',
      ForgotPassword: 'forgot-password',
      ResetPassword: 'reset-password',
    },
  },
};

/**
 * Decide entre el stack de auth y el shell principal según haya sesión (design.md D3 de
 * scaffold-frontend-project). Con sesión, además espera a `GET /me` antes de mostrar el shell
 * (design.md D2 de add-identity-auth: confirma que el access token sigue siendo válido y completa
 * `email`/`estado`, dejando que el refresh automático del cliente HTTP resuelva un token vencido).
 * `onAuthExpired` es el punto donde una capability futura puede enganchar feedback visual (ej. un
 * snackbar "tu sesión expiró") sin acoplar httpClient a React Navigation directamente.
 */
export function RootNavigator() {
  const sesion = useSessionStore((state) => state.sesion);
  const hidratada = useSessionStore((state) => state.hidratada);
  const hidratar = useSessionStore((state) => state.hidratar);
  const actualizarPerfil = useSessionStore((state) => state.actualizarPerfil);

  useEffect(() => {
    hidratar();
    setOnAuthExpired(() => {
      // Extensión futura: mostrar feedback visual de sesión expirada.
    });
  }, [hidratar]);

  const meQuery = useMe();

  useEffect(() => {
    if (meQuery.data) {
      actualizarPerfil({ email: meQuery.data.email, estado: meQuery.data.estado });
    }
  }, [meQuery.data, actualizarPerfil]);

  if (!hidratada || (sesion && meQuery.isLoading)) {
    return <LoadingState />;
  }

  // Sesión presente pero /me falló sin ser un 401 que ya haya limpiado la sesión (p. ej. error de
  // red al abrir la app) — no se descarta la sesión, se ofrece reintentar (spec "Error de red al
  // hidratar").
  if (sesion && meQuery.isError) {
    return <ErrorState onRetry={() => meQuery.refetch()} />;
  }

  return <NavigationContainer linking={linking}>{sesion ? <MainTabs /> : <AuthStack />}</NavigationContainer>;
}
