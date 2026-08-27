import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import { HelperText, TextInput } from 'react-native-paper';

import { spacing } from '../theme/theme';

export type AppTextFieldProps = ComponentProps<typeof TextInput> & {
  /** Mensaje mostrado bajo el campo (error de validación o texto de ayuda). No reemplaza
   * ni modifica la lógica de validación existente — solo la presenta. */
  helperText?: string;
};

/**
 * Campo de formulario único del Design System: agrupa el `TextInput` + `HelperText` de
 * Paper que hoy cada pantalla arma a mano, con el mismo layout (`View` + margen inferior).
 * Reenvía cualquier prop de Paper (`testID`, `secureTextEntry`, `keyboardType`, ...) sin
 * transformarla.
 */
export function AppTextField({ helperText, error, style, ...rest }: AppTextFieldProps) {
  return (
    <View style={styles.campo}>
      <TextInput error={error} style={style} {...rest} />
      {helperText ? (
        <HelperText type={error ? 'error' : 'info'} visible>
          {helperText}
        </HelperText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  campo: {
    marginBottom: spacing.xs,
  },
});
