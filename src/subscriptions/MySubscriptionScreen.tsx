import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { ErrorState } from '../shared/components/ErrorState';
import { LoadingState } from '../shared/components/LoadingState';
import { spacing } from '../shared/theme/theme';
import { useMySubscription } from './hooks/useMySubscription';

export function MySubscriptionScreen() {
  const suscripcion = useMySubscription();

  if (suscripcion.isLoading) {
    return <LoadingState testID="mi-plan-cargando" />;
  }

  if (suscripcion.isError) {
    return <ErrorState onRetry={() => suscripcion.refetch()} />;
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
  texto: {
    marginTop: spacing.sm,
  },
});
