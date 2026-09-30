import { StyleSheet, useColorScheme, View } from 'react-native';
import { Icon, Text } from 'react-native-paper';

import { AppButton } from '../../shared/components/Button';
import { darkColors, lightColors } from '../../shared/theme/colors';
import { radius } from '../../shared/theme/radius';
import { spacing } from '../../shared/theme/theme';

export interface AvisoReservaInformalProps {
  testID?: string;
  /** Texto del aviso; por defecto, el del organizador con reserva ya creada. */
  mensaje?: string;
  /** Si se indica, muestra la acción para ir a hacer el pago formal. */
  onPagarFormalmente?: () => void;
}

const MENSAJE_POR_DEFECTO =
  'Tu reserva de la cancha es informal: otra persona puede desplazarla con una reserva protegida hasta que hagas el pago formal.';

/** Alerta de reserva informal (encuentro-creacion-completa): la reserva que crea un encuentro con
 * cancha queda informal y puede ser desplazada hasta que el organizador la formalice. */
export function AvisoReservaInformal({
  testID,
  mensaje = MENSAJE_POR_DEFECTO,
  onPagarFormalmente,
}: AvisoReservaInformalProps) {
  const colores = useColorScheme() === 'dark' ? darkColors : lightColors;

  return (
    <View
      testID={testID}
      accessibilityRole="alert"
      style={[styles.contenedor, { borderLeftColor: colores.warning, backgroundColor: colores.surfaceSecondary }]}
    >
      <View style={styles.fila}>
        <Icon source="alert-outline" size={22} color={colores.warning} />
        <Text variant="bodyMedium" style={styles.texto}>
          {mensaje}
        </Text>
      </View>
      {onPagarFormalmente ? (
        <AppButton
          variant="primary"
          icon="cash-check"
          testID={testID ? `${testID}-pagar` : undefined}
          onPress={onPagarFormalmente}
          style={styles.boton}
        >
          Hacer pago formal
        </AppButton>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    borderLeftWidth: 4,
    borderRadius: radius.md,
    padding: spacing.md,
    marginVertical: spacing.sm,
  },
  fila: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'flex-start',
  },
  texto: {
    flex: 1,
  },
  boton: {
    marginTop: spacing.sm,
    alignSelf: 'flex-start',
  },
});
