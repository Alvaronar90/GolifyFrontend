import { StyleSheet, View } from 'react-native';
import { ActivityIndicator } from 'react-native-paper';

import { spacing } from '../theme/theme';

export type LoadingStateProps = {
  testID?: string;
};

/** Estado de carga único del Design System — reemplaza el `styles.centro` + `ActivityIndicator` repetido en cada pantalla. */
export function LoadingState({ testID }: LoadingStateProps) {
  return (
    <View style={styles.centro} testID={testID}>
      <ActivityIndicator size="large" />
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
