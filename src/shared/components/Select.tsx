import { useState } from 'react';
import { ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Dialog, RadioButton, TextInput, TouchableRipple } from 'react-native-paper';

import { spacing } from '../theme/theme';
import { AppModal } from './AppModal';

export interface OpcionSelect<T extends string> {
  value: T;
  label: string;
}

export type AppSelectProps<T extends string> = {
  label: string;
  value: T;
  options: OpcionSelect<T>[];
  onValueChange: (value: T) => void;
  /** Prefijo de testIDs: el campo usa `testID`, cada opción `${testID}-opcion-${value}`. */
  testID?: string;
  style?: StyleProp<ViewStyle>;
};

/**
 * Selector de una sola opción del Design System para filtros: reemplaza a `SegmentedButtons`,
 * que en pantallas angostas recortaba las etiquetas. Muestra la opción elegida con el texto
 * completo en un campo de solo lectura y abre un diálogo con la lista de opciones.
 */
export function AppSelect<T extends string>({ label, value, options, onValueChange, testID, style }: AppSelectProps<T>) {
  const [abierto, setAbierto] = useState(false);
  const seleccionada = options.find((opcion) => opcion.value === value);

  function elegir(valor: string) {
    setAbierto(false);
    if (valor !== value) onValueChange(valor as T);
  }

  return (
    <View style={[styles.campo, style]}>
      <TouchableRipple
        testID={testID}
        onPress={() => setAbierto(true)}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${seleccionada?.label ?? ''}`}
        borderless
      >
        <View pointerEvents="none">
          <TextInput
            mode="outlined"
            label={label}
            value={seleccionada?.label ?? ''}
            editable={false}
            dense
            right={<TextInput.Icon icon="chevron-down" />}
          />
        </View>
      </TouchableRipple>

      <AppModal visible={abierto} onDismiss={() => setAbierto(false)} testID={testID ? `${testID}-dialogo` : undefined}>
        <Dialog.Title>{label}</Dialog.Title>
        <Dialog.ScrollArea style={styles.area}>
          <ScrollView>
            <RadioButton.Group value={value} onValueChange={elegir}>
              {options.map((opcion) => (
                <RadioButton.Item
                  key={opcion.value}
                  testID={testID ? `${testID}-opcion-${opcion.value}` : undefined}
                  label={opcion.label}
                  value={opcion.value}
                  labelStyle={styles.etiqueta}
                />
              ))}
            </RadioButton.Group>
          </ScrollView>
        </Dialog.ScrollArea>
      </AppModal>
    </View>
  );
}

const styles = StyleSheet.create({
  campo: {
    marginBottom: spacing.sm,
  },
  area: {
    maxHeight: 400,
    paddingHorizontal: 0,
  },
  etiqueta: {
    flexShrink: 1,
  },
});
