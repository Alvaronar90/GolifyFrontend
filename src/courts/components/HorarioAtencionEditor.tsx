import { StyleSheet, View } from 'react-native';
import { Checkbox, Text } from 'react-native-paper';

import { AppTextField } from '../../shared/components/Input';
import { spacing } from '../../shared/theme/theme';
import type { DiaSemana, HorarioAtencion } from '../api/types';

export type RangoHorario = { horaInicio: string; horaFin: string } | null;
export type HorarioSemanal = Record<DiaSemana, RangoHorario>;

const DIAS: { valor: DiaSemana; etiqueta: string }[] = [
  { valor: 'LUNES', etiqueta: 'Lunes' },
  { valor: 'MARTES', etiqueta: 'Martes' },
  { valor: 'MIERCOLES', etiqueta: 'Miércoles' },
  { valor: 'JUEVES', etiqueta: 'Jueves' },
  { valor: 'VIERNES', etiqueta: 'Viernes' },
  { valor: 'SABADO', etiqueta: 'Sábado' },
  { valor: 'DOMINGO', etiqueta: 'Domingo' },
];

export const ETIQUETAS_DIA_SEMANA: Record<DiaSemana, string> = DIAS.reduce(
  (acc, dia) => ({ ...acc, [dia.valor]: dia.etiqueta }),
  {} as Record<DiaSemana, string>,
);

export function horarioVacio(): HorarioSemanal {
  return DIAS.reduce((acc, dia) => ({ ...acc, [dia.valor]: null }), {} as HorarioSemanal);
}

export function horarioDesdeLista(lista: HorarioAtencion[]): HorarioSemanal {
  const base = horarioVacio();
  for (const item of lista) {
    base[item.diaSemana] = { horaInicio: item.horaInicio, horaFin: item.horaFin };
  }
  return base;
}

export function listaDesdeHorario(horario: HorarioSemanal): HorarioAtencion[] {
  return DIAS.filter((dia) => horario[dia.valor] !== null).map((dia) => ({
    diaSemana: dia.valor,
    horaInicio: horario[dia.valor]!.horaInicio,
    horaFin: horario[dia.valor]!.horaFin,
  }));
}

const FORMATO_HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Un rango es inválido si algún día activo tiene horas vacías/mal formadas, o `horaInicio` no es
 * anterior a `horaFin` (mismo `CHECK` que valida el backend). */
export function horarioTieneRangoInvalido(horario: HorarioSemanal): boolean {
  return DIAS.some((dia) => {
    const rango = horario[dia.valor];
    if (!rango) {
      return false;
    }
    if (!FORMATO_HORA.test(rango.horaInicio) || !FORMATO_HORA.test(rango.horaFin)) {
      return true;
    }
    return rango.horaInicio >= rango.horaFin;
  });
}

export interface HorarioAtencionEditorProps {
  value: HorarioSemanal;
  onChange: (value: HorarioSemanal) => void;
}

/**
 * Editor de horario de atención por día de la semana (contrato de `cancha-activacion-aprobacion`).
 * MVP de un solo rango por día — cubre el caso de negocio real (horario típico de atención) sin la
 * complejidad de listas dinámicas por día; el backend acepta múltiples rangos por día, este editor
 * simplemente no los produce todavía (YAGNI, se puede ampliar si se pide).
 */
export function HorarioAtencionEditor({ value, onChange }: HorarioAtencionEditorProps) {
  function alternarDia(dia: DiaSemana) {
    const activo = value[dia] !== null;
    onChange({ ...value, [dia]: activo ? null : { horaInicio: '', horaFin: '' } });
  }

  function actualizarHora(dia: DiaSemana, campo: 'horaInicio' | 'horaFin', texto: string) {
    const actual = value[dia];
    if (!actual) {
      return;
    }
    onChange({ ...value, [dia]: { ...actual, [campo]: texto } });
  }

  return (
    <View style={styles.contenedor}>
      <Text variant="titleSmall" style={styles.titulo}>
        Horario de atención (opcional)
      </Text>
      {DIAS.map((dia) => {
        const rango = value[dia.valor];
        return (
          <View key={dia.valor} style={styles.fila}>
            <Checkbox.Item
              testID={`horario-dia-${dia.valor}`}
              label={dia.etiqueta}
              status={rango ? 'checked' : 'unchecked'}
              onPress={() => alternarDia(dia.valor)}
            />
            {rango ? (
              <View style={styles.horas}>
                <AppTextField
                  testID={`horario-inicio-${dia.valor}`}
                  label="Desde (HH:MM)"
                  value={rango.horaInicio}
                  onChangeText={(texto) => actualizarHora(dia.valor, 'horaInicio', texto)}
                  style={styles.campoHora}
                />
                <AppTextField
                  testID={`horario-fin-${dia.valor}`}
                  label="Hasta (HH:MM)"
                  value={rango.horaFin}
                  onChangeText={(texto) => actualizarHora(dia.valor, 'horaFin', texto)}
                  style={styles.campoHora}
                />
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    marginVertical: spacing.sm,
  },
  titulo: {
    marginBottom: spacing.xs,
  },
  fila: {
    marginBottom: spacing.xs,
  },
  horas: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  campoHora: {
    flex: 1,
  },
});
