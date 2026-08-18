import { NavigationContainer } from '@react-navigation/native';
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { setOnAuthExpired } from '../api/httpClient';
import { useSessionStore } from '../session/sessionStore';
import { MainTabs } from './MainTabs';
import { AuthStack } from '../../identity/AuthStack';

/**
 * Decide entre el stack de auth y el shell principal según haya sesión (design.md D3 de
 * scaffold-frontend-project). `onAuthExpired` es el punto donde una capability futura puede
 * enganchar feedback visual (ej. un snackbar "tu sesión expiró") sin acoplar httpClient a
 * React Navigation directamente.
 */
export function RootNavigator() {
  const sesion = useSessionStore((state) => state.sesion);
  const hidratada = useSessionStore((state) => state.hidratada);
  const hidratar = useSessionStore((state) => state.hidratar);

  useEffect(() => {
    hidratar();
    setOnAuthExpired(() => {
      // Extensión futura: mostrar feedback visual de sesión expirada.
    });
  }, [hidratar]);

  if (!hidratada) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return <NavigationContainer>{sesion ? <MainTabs /> : <AuthStack />}</NavigationContainer>;
}
