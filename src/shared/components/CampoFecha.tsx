import DateTimePicker from '@react-native-community/datetimepicker';
import { useState } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

import { AppButton } from './Button';

export interface CampoFechaProps {
  testID: string;
  valor: Date | null;
  onCambiar: (fecha: Date) => void;
  modo: 'date' | 'time';
  etiquetaVacia: string;
  /** Ej. "Desde"/"Hasta" — antepuesto al valor formateado cuando `valor` no es null. */
  prefijo?: string;
  minimumDate?: Date;
  maximumDate?: Date;
  /** Con qué fecha abre el picker nativo si `valor` todavía es `null` (por defecto, hoy). Sin efecto en web. */
  valorInicial?: Date;
  style?: StyleProp<ViewStyle>;
}

function formatearValor(fecha: Date, modo: 'date' | 'time', prefijo?: string): string {
  const base = modo === 'time' ? fecha.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : fecha.toLocaleDateString();
  return prefijo ? `${prefijo} ${base}` : base;
}

/**
 * Selector de fecha/hora cross-platform: en iOS/Android usa `@react-native-community/datetimepicker`
 * (botón que despliega el picker nativo, como antes). Esa librería no tiene implementación de web
 * (su fallback genérico solo hace `console.warn` y renderiza `null`) — `CampoFecha.web.tsx` cubre
 * ese target con un `<input type="date"|"time">` nativo del navegador.
 */
export function CampoFecha({ testID, valor, onCambiar, modo, etiquetaVacia, prefijo, minimumDate, maximumDate, valorInicial, style }: CampoFechaProps) {
  const [mostrar, setMostrar] = useState(false);

  return (
    <>
      <AppButton variant="outline" testID={testID} onPress={() => setMostrar(true)} style={style}>
        {valor ? formatearValor(valor, modo, prefijo) : etiquetaVacia}
      </AppButton>
      {mostrar ? (
        <DateTimePicker
          value={valor ?? valorInicial ?? new Date()}
          mode={modo}
          minimumDate={minimumDate}
          maximumDate={maximumDate}
          onChange={(_evento, seleccion) => {
            setMostrar(false);
            if (seleccion) {
              onCambiar(seleccion);
            }
          }}
        />
      ) : null}
    </>
  );
}
