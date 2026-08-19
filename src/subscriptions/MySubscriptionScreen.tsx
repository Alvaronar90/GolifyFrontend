import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Button, Text } from 'react-native-paper';

import { spacing } from '../shared/theme/theme';
import { useMySubscription } from './hooks/useMySubscription';

export function MySubscriptionScreen() {
  const suscripcion = useMySubscription();

  if (suscripcion.isLoading) {
    return (
      <View style={styles.centro} testID="mi-plan-cargando">
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (suscripcion.isError) {
    return (
      <View style={styles.centro}>
        <Text variant="bodyMedium" style={styles.mensaje}>
          No se pudo conectar con el servidor.
        </Text>
        <Button mode="contained" onPress={() => suscripcion.refetch()}>
          Reintentar
        </Button>
      </View>
    );
  }

  const datos = suscripcion.data!;

  return (
    <View style={styles.container}>
      <Text variant="headlineSmall">Mi plan</Text>
      {datos.tienePremium ? (
        <>
          <Text variant="bodyMedium" testID="mi-plan-con-premium" style={styles.texto}>
            Tenés Premium activo.
          </Text>
          {datos.activadaEn ? (
            <Text variant="bodySmall">Activo desde {new Date(datos.activadaEn).toLocaleDateString()}</Text>
          ) : null}
        </>
      ) : (
        <Text variant="bodyMedium" testID="mi-plan-sin-premium" style={styles.texto}>
          No tenés Premium todavía. La activación es manual — contactá a un administrador para
          activarla.
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: spacing.lg,
    gap: spacing.xs,
  },
  centro: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  texto: {
    marginTop: spacing.sm,
  },
  mensaje: {
    marginBottom: spacing.md,
    textAlign: 'center',
  },
});
