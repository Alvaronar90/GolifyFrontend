import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import { spacing } from '../theme/theme';

interface PlaceholderScreenProps {
  titulo: string;
  descripcion?: string;
}

/** Pantalla de relleno para el shell de navegación del scaffold — cada capability futura la reemplaza. */
export function PlaceholderScreen({ titulo, descripcion }: PlaceholderScreenProps) {
  return (
    <View style={styles.container}>
      <Text variant="headlineSmall">{titulo}</Text>
      {descripcion ? (
        <Text variant="bodyMedium" style={styles.descripcion}>
          {descripcion}
        </Text>
      ) : null}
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
  descripcion: {
    marginTop: spacing.sm,
    textAlign: 'center',
  },
});
