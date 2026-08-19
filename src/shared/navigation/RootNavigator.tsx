import { NavigationContainer } from '@react-navigation/native';
import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Button, Text } from 'react-native-paper';

import { useMe } from '../../identity/hooks/useMe';
import { AuthStack } from '../../identity/AuthStack';
import { setOnAuthExpired } from '../api/httpClient';
import { useSessionStore } from '../session/sessionStore';
import { spacing } from '../theme/theme';
import { MainTabs } from './MainTabs';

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
    return (
      <View style={styles.centro}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  // Sesión presente pero /me falló sin ser un 401 que ya haya limpiado la sesión (p. ej. error de
  // red al abrir la app) — no se descarta la sesión, se ofrece reintentar (spec "Error de red al
  // hidratar").
  if (sesion && meQuery.isError) {
    return (
      <View style={styles.centro}>
        <Text variant="bodyMedium" style={styles.mensajeError}>
          No se pudo conectar con el servidor.
        </Text>
        <Button mode="contained" onPress={() => meQuery.refetch()}>
          Reintentar
        </Button>
      </View>
    );
  }

  return <NavigationContainer>{sesion ? <MainTabs /> : <AuthStack />}</NavigationContainer>;
}

const styles = StyleSheet.create({
  centro: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  mensajeError: {
    marginBottom: spacing.md,
    textAlign: 'center',
  },
});
