import { View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';

import { radius, spacing, typography } from '../theme/theme';
import type { CampoFechaProps } from './CampoFecha';

function pad(numero: number): string {
  return String(numero).padStart(2, '0');
}

function aValorInput(fecha: Date, modo: 'date' | 'time'): string {
  if (modo === 'time') {
    return `${pad(fecha.getHours())}:${pad(fecha.getMinutes())}`;
  }
  return `${fecha.getFullYear()}-${pad(fecha.getMonth() + 1)}-${pad(fecha.getDate())}`;
}

/** Preserva la parte de la fecha que el input no controla (hora al elegir fecha, fecha al elegir hora) — mismo comportamiento que el picker nativo, que solo cambia la parte editada. */
function desdeValorInput(valorTexto: string, modo: 'date' | 'time', base: Date | null): Date | null {
  if (!valorTexto) {
    return null;
  }
  const fecha = base ? new Date(base) : new Date();
  if (modo === 'time') {
    const [horas, minutos] = valorTexto.split(':').map(Number);
    if (Number.isNaN(horas) || Number.isNaN(minutos)) {
      return null;
    }
    fecha.setHours(horas, minutos, 0, 0);
  } else {
    const [anio, mes, dia] = valorTexto.split('-').map(Number);
    if (Number.isNaN(anio) || Number.isNaN(mes) || Number.isNaN(dia)) {
      return null;
    }
    fecha.setFullYear(anio, mes - 1, dia);
  }
  return fecha;
}

/**
 * Variante web de `CampoFecha` (ver ese archivo): `@react-native-community/datetimepicker` no
 * tiene implementación de navegador, así que acá se usa un `<input type="date"|"time">` nativo del
 * navegador en su lugar. Metro/webpack resuelve este archivo automáticamente en el bundle web por
 * el sufijo `.web.tsx` (mismo mecanismo que usa la propia librería para sus variantes
 * `.ios.js`/`.android.js`); no lo ejercen los tests de Jest, que resuelven la plataforma nativa.
 */
export function CampoFecha({ testID, valor, onCambiar, modo, etiquetaVacia, prefijo, minimumDate, maximumDate, style }: CampoFechaProps) {
  const theme = useTheme();

  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }, style]}>
      {prefijo ? <Text variant="bodyMedium">{prefijo}</Text> : null}
      <input
        data-testid={testID}
        type={modo}
        aria-label={etiquetaVacia}
        value={valor ? aValorInput(valor, modo) : ''}
        min={minimumDate ? aValorInput(minimumDate, modo) : undefined}
        max={maximumDate ? aValorInput(maximumDate, modo) : undefined}
        onChange={(evento) => {
          const nueva = desdeValorInput(evento.target.value, modo, valor);
          if (nueva) {
            onCambiar(nueva);
          }
        }}
        style={{
          // Padding fino ajustado para un <input> HTML nativo (no hay equivalente de spacing
          // asimétrico limpio en la escala de tokens) — el resto sí usa tokens del Design System.
          padding: '10px 12px',
          borderRadius: radius.sm,
          border: `1px solid ${theme.colors.outline}`,
          backgroundColor: theme.colors.surface,
          color: theme.colors.onSurface,
          fontSize: typography.body.fontSize,
          fontFamily: 'inherit',
        }}
      />
    </View>
  );
}
