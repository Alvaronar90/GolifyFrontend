import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import { Dialog, Portal } from 'react-native-paper';

import { spacing } from '../theme/theme';

export type AppModalProps = {
  visible: boolean;
  onDismiss: () => void;
  testID?: string;
  children: ReactNode;
};

/**
 * Wrapper mínimo del Design System sobre `Portal` + `Dialog` de Paper (design.md D6 de
 * integrate-registration-player-onboarding) — no existía ningún componente de modal reutilizable
 * antes de este change. Sin lógica de contenido propia: el llamador arma el contenido como
 * `children`.
 */
export function AppModal({ visible, onDismiss, testID, children }: AppModalProps) {
  return (
    <Portal>
      <Dialog visible={visible} onDismiss={onDismiss} testID={testID} style={styles.dialogo}>
        {children}
      </Dialog>
    </Portal>
  );
}

const styles = StyleSheet.create({
  dialogo: {
    marginHorizontal: spacing.lg,
  },
});
