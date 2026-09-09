import { StyleSheet, View } from 'react-native';

import { AppButton } from '../../shared/components/Button';
import { spacing } from '../../shared/theme/theme';

export interface OpcionSelectorMultiple<T> {
  valor: T;
  etiqueta: string;
}

export interface SelectorMultipleProps<T> {
  testIdPrefix: string;
  opciones: OpcionSelectorMultiple<T>[];
  seleccionados: T[];
  onCambiar: (seleccionados: T[]) => void;
}

/** Chips de selección múltiple reusando el patrón ya establecido de alternar `AppButton` entre
 * `primary`/`outline` (ej. checklist de asistencia de MatchDetailScreen) — evita introducir un
 * componente de UI nuevo para horas/meses/días de la semana (design.md Decisión #2 de
 * cancha-disponibilidad-configurable). */
export function SelectorMultiple<T extends string | number>({
  testIdPrefix,
  opciones,
  seleccionados,
  onCambiar,
}: SelectorMultipleProps<T>) {
  function alternar(valor: T) {
    if (seleccionados.includes(valor)) {
      onCambiar(seleccionados.filter((v) => v !== valor));
    } else {
      onCambiar([...seleccionados, valor]);
    }
  }

  return (
    <View style={styles.contenedor}>
      {opciones.map((opcion) => (
        <AppButton
          key={String(opcion.valor)}
          variant={seleccionados.includes(opcion.valor) ? 'primary' : 'outline'}
          testID={`${testIdPrefix}-${opcion.valor}`}
          onPress={() => alternar(opcion.valor)}
          style={styles.chip}
          compact
        >
          {opcion.etiqueta}
        </AppButton>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  chip: {
    marginBottom: spacing.xs,
  },
});
