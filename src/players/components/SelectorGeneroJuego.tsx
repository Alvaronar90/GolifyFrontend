import { View } from 'react-native';
import { Checkbox } from 'react-native-paper';

import type { GeneroBase } from '../api/types';

export interface SelectorGeneroJuegoValue {
  generoBase: GeneroBase | null;
  juegaMixto: boolean;
}

export interface SelectorGeneroJuegoProps {
  value: SelectorGeneroJuegoValue;
  onChange: (value: SelectorGeneroJuegoValue) => void;
}

/**
 * Género de juego (design.md D1): `generoBase` respaldado por dos `Checkbox.Item` que se
 * comportan como radio — tocar uno lo asigna como único valor del campo (lo que ya excluye al
 * otro porque comparten el mismo campo, sin lógica de exclusión ad hoc), tocar el ya
 * seleccionado lo vuelve a `null`. `juegaMixto` es un `Checkbox.Item` totalmente independiente.
 */
export function SelectorGeneroJuego({ value, onChange }: SelectorGeneroJuegoProps) {
  function alternarGeneroBase(genero: GeneroBase) {
    onChange({ ...value, generoBase: value.generoBase === genero ? null : genero });
  }

  return (
    <View>
      <Checkbox.Item
        testID="genero-masculino"
        label="Masculino"
        status={value.generoBase === 'MASCULINO' ? 'checked' : 'unchecked'}
        onPress={() => alternarGeneroBase('MASCULINO')}
      />
      <Checkbox.Item
        testID="genero-femenino"
        label="Femenino"
        status={value.generoBase === 'FEMENINO' ? 'checked' : 'unchecked'}
        onPress={() => alternarGeneroBase('FEMENINO')}
      />
      <Checkbox.Item
        testID="genero-mixto"
        label="Mixto"
        status={value.juegaMixto ? 'checked' : 'unchecked'}
        onPress={() => onChange({ ...value, juegaMixto: !value.juegaMixto })}
      />
    </View>
  );
}
