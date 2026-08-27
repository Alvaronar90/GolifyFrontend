import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { spacing } from '../theme/theme';

export type EmptyStateProps = {
  message: string;
  testID?: string;
};

/** Estado vacío único del Design System — reemplaza el mensaje "no hay resultados" redactado a mano en cada pantalla. */
export function EmptyState({ message, testID }: EmptyStateProps) {
  return (
    <View style={styles.centro} testID={testID}>
      <Text variant="bodyMedium">{message}</Text>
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
});
