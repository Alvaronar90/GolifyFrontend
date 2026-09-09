import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SegmentedButtons, Text } from 'react-native-paper';

import { AppButton } from '../../shared/components/Button';
import { spacing } from '../../shared/theme/theme';
import { useApplyBaseConfig } from '../hooks/useApplyBaseConfig';
import type { DiaSemana } from '../api/types';
import { HORAS_DEL_DIA } from './horasDelDia';
import { SelectorMultiple } from './SelectorMultiple';

const MESES: { valor: number; etiqueta: string }[] = [
  { valor: 1, etiqueta: 'Enero' },
  { valor: 2, etiqueta: 'Febrero' },
  { valor: 3, etiqueta: 'Marzo' },
  { valor: 4, etiqueta: 'Abril' },
  { valor: 5, etiqueta: 'Mayo' },
  { valor: 6, etiqueta: 'Junio' },
  { valor: 7, etiqueta: 'Julio' },
  { valor: 8, etiqueta: 'Agosto' },
  { valor: 9, etiqueta: 'Septiembre' },
  { valor: 10, etiqueta: 'Octubre' },
  { valor: 11, etiqueta: 'Noviembre' },
  { valor: 12, etiqueta: 'Diciembre' },
];

const DIAS_SEMANA: { valor: DiaSemana; etiqueta: string }[] = [
  { valor: 'LUNES', etiqueta: 'Lunes' },
  { valor: 'MARTES', etiqueta: 'Martes' },
  { valor: 'MIERCOLES', etiqueta: 'Miércoles' },
  { valor: 'JUEVES', etiqueta: 'Jueves' },
  { valor: 'VIERNES', etiqueta: 'Viernes' },
  { valor: 'SABADO', etiqueta: 'Sábado' },
  { valor: 'DOMINGO', etiqueta: 'Domingo' },
];

export interface ConfiguracionBaseFormProps {
  canchaId: string;
}

/** Configuración base de disponibilidad (Secciones 2-5 del requisito): año + meses + días de la
 * semana + horas → genera el calendario. El backend nunca sobreescribe una excepción ya hecha al
 * reaplicar (design.md Decisión #3 del backend), así que reenviar esta misma configuración más
 * adelante es seguro. El calendario se refresca solo (la mutación invalida su query key), sin
 * necesidad de un callback explícito acá. */
export function ConfiguracionBaseForm({ canchaId }: ConfiguracionBaseFormProps) {
  const anioActual = new Date().getFullYear();
  const [anio, setAnio] = useState(anioActual);
  const [meses, setMeses] = useState<number[]>([]);
  const [dias, setDias] = useState<DiaSemana[]>([]);
  const [horas, setHoras] = useState<string[]>([]);
  const aplicar = useApplyBaseConfig(canchaId);

  const incompleto = meses.length === 0 || dias.length === 0 || horas.length === 0;

  async function onSubmit() {
    if (incompleto) {
      return;
    }
    try {
      await aplicar.mutateAsync({ anio, meses, diasSemana: dias, horas });
      setMeses([]);
      setDias([]);
      setHoras([]);
    } catch {
      // El error ya queda reflejado en aplicar.error, mostrado más abajo.
    }
  }

  return (
    <View style={styles.contenedor} testID="disponibilidad-base-form">
      <Text variant="titleMedium" style={styles.titulo}>
        Configuración base
      </Text>

      <Text variant="bodyMedium" style={styles.etiquetaCampo}>
        Año
      </Text>
      <SegmentedButtons
        value={String(anio)}
        onValueChange={(valor) => setAnio(Number(valor))}
        buttons={[anioActual, anioActual + 1, anioActual + 2].map((a) => ({ value: String(a), label: String(a) }))}
        style={styles.campo}
      />

      <Text variant="bodyMedium" style={styles.etiquetaCampo}>
        Meses
      </Text>
      <SelectorMultiple testIdPrefix="disponibilidad-mes" opciones={MESES} seleccionados={meses} onCambiar={setMeses} />

      <Text variant="bodyMedium" style={[styles.etiquetaCampo, styles.espacioArriba]}>
        Días disponibles
      </Text>
      <SelectorMultiple testIdPrefix="disponibilidad-dia-semana" opciones={DIAS_SEMANA} seleccionados={dias} onCambiar={setDias} />

      <Text variant="bodyMedium" style={[styles.etiquetaCampo, styles.espacioArriba]}>
        Horario base
      </Text>
      <SelectorMultiple testIdPrefix="disponibilidad-hora" opciones={HORAS_DEL_DIA} seleccionados={horas} onCambiar={setHoras} />

      {incompleto ? (
        <Text variant="bodySmall" style={styles.ayuda}>
          Elegí al menos un mes, un día de la semana y una hora para poder aplicar.
        </Text>
      ) : null}

      {aplicar.isError ? (
        <Text variant="bodyMedium" style={styles.mensajeError}>
          No se pudo aplicar la configuración. Revisá tu conexión e intentá de nuevo.
        </Text>
      ) : null}

      <AppButton
        variant="primary"
        testID="disponibilidad-base-aplicar"
        onPress={onSubmit}
        loading={aplicar.isPending}
        disabled={aplicar.isPending || incompleto}
        style={styles.boton}
      >
        Aplicar
      </AppButton>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    marginBottom: spacing.lg,
  },
  titulo: {
    marginBottom: spacing.sm,
  },
  etiquetaCampo: {
    marginBottom: spacing.xs,
  },
  espacioArriba: {
    marginTop: spacing.sm,
  },
  campo: {
    marginBottom: spacing.sm,
  },
  ayuda: {
    marginTop: spacing.sm,
  },
  mensajeError: {
    marginTop: spacing.sm,
  },
  boton: {
    marginTop: spacing.md,
  },
});
