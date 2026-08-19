import { StyleSheet, View } from 'react-native';
import { Button, Text } from 'react-native-paper';

import { useSessionStore } from '../shared/session/sessionStore';
import { spacing } from '../shared/theme/theme';
import { useLogout } from './hooks/useLogout';

/** Mínimo indispensable para probar el flujo de logout (design.md Non-Goals de add-identity-auth) — la pantalla de perfil real es responsabilidad de la capability players. */
export function ProfileScreen() {
  const sesion = useSessionStore((state) => state.sesion);
  const logout = useLogout();

  return (
    <View style={styles.container}>
      <Text variant="headlineSmall">Perfil</Text>
      {sesion?.email ? (
        <Text variant="bodyMedium" style={styles.email}>
          {sesion.email}
        </Text>
      ) : null}
      <Button mode="outlined" onPress={() => logout.mutate()} loading={logout.isPending} style={styles.boton}>
        Cerrar sesión
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  email: {
    marginTop: spacing.sm,
  },
  boton: {
    marginTop: spacing.lg,
  },
});
