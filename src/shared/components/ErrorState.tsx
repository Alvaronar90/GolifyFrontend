import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { spacing } from '../theme/theme';
import { AppButton } from './Button';

export type ErrorStateProps = {
  message?: string;
  onRetry: () => void;
  testID?: string;
  retryTestID?: string;
};

/**
 * Estado de error único del Design System — mensaje + "Reintentar". `onRetry` es el mismo
 * `refetch`/callback que ya usa cada pantalla; este componente no agrega lógica de reintento
 * propia, solo la presentación.
 */
export function ErrorState({
  message = 'No se pudo conectar con el servidor.',
  onRetry,
  testID,
  retryTestID,
}: ErrorStateProps) {
  return (
    <View style={styles.centro} testID={testID}>
      <Text variant="bodyMedium" style={styles.mensaje}>
        {message}
      </Text>
      <AppButton variant="primary" onPress={onRetry} testID={retryTestID}>
        Reintentar
      </AppButton>
    </View>
  );
}

const styles = StyleSheet.create({
  centro: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  mensaje: {
    marginBottom: spacing.md,
    textAlign: 'center',
  },
});
