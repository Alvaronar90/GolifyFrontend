import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import DateTimePicker from '@react-native-community/datetimepicker';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Button, HelperText, SegmentedButtons, Text, TextInput } from 'react-native-paper';

import { ApiError } from '../shared/api/httpClient';
import { spacing } from '../shared/theme/theme';
import { useCreateMatch } from './hooks/useCreateMatch';
import type { Nivel } from './api/types';
import type { MatchesStackParamList } from './MatchesStack';

interface FormValues {
  titulo: string;
  descripcion: string;
  nivel: Nivel;
  cupoMaximo: string;
}

/** D1 de design.md: la presencia de `reservaId` decide el modo — con reserva hereda cancha y
 * horario (no se piden), sin reserva se piden fecha/hora futuras. */
export function MatchCreateScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<MatchesStackParamList, 'MatchCreate'>>();
  const { params } = useRoute<RouteProp<MatchesStackParamList, 'MatchCreate'>>();
  const reservaId = params.reservaId;

  const [fecha, setFecha] = useState(new Date());
  const [horaInicio, setHoraInicio] = useState(() => {
    const d = new Date();
    d.setHours(d.getHours() + 1, 0, 0, 0);
    return d;
  });
  const [horaFin, setHoraFin] = useState(() => {
    const d = new Date();
    d.setHours(d.getHours() + 2, 0, 0, 0);
    return d;
  });
  const [mostrarSelector, setMostrarSelector] = useState<'fecha' | 'inicio' | 'fin' | null>(null);

  const crear = useCreateMatch();

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({ defaultValues: { titulo: '', descripcion: '', nivel: 'PRINCIPIANTE', cupoMaximo: '4' } });

  const onSubmit = handleSubmit(async (valores) => {
    const cupo = Number(valores.cupoMaximo);
    if (!Number.isInteger(cupo) || cupo < 2) {
      return;
    }
    const datos = reservaId
      ? { titulo: valores.titulo, descripcion: valores.descripcion || undefined, nivel: valores.nivel, cupoMaximo: cupo, reservaId }
      : {
          titulo: valores.titulo,
          descripcion: valores.descripcion || undefined,
          nivel: valores.nivel,
          cupoMaximo: cupo,
          inicio: combinarFechaYHora(fecha, horaInicio).toISOString(),
          fin: combinarFechaYHora(fecha, horaFin).toISOString(),
        };
    try {
      const encuentro = await crear.mutateAsync(datos);
      navigation.replace('MatchDetail', { encuentroId: encuentro.id });
    } catch {
      // El error ya queda reflejado en crear.error, mostrado más abajo.
    }
  });

  const cupoInvalido = (valor: string) => {
    const numero = Number(valor);
    return Number.isInteger(numero) && numero >= 2;
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {reservaId ? (
        <Text variant="bodyMedium" style={styles.campo} testID="encuentro-hereda-reserva">
          Este encuentro va a heredar la cancha y el horario de tu reserva.
        </Text>
      ) : null}

      <Controller
        control={control}
        name="titulo"
        rules={{ required: true }}
        render={({ field }) => (
          <View style={styles.campo}>
            <TextInput testID="encuentro-titulo" label="Título" value={field.value} onChangeText={field.onChange} error={!!errors.titulo} />
            <HelperText type="error" visible={!!errors.titulo}>
              El título es obligatorio.
            </HelperText>
          </View>
        )}
      />

      <Controller
        control={control}
        name="descripcion"
        render={({ field }) => (
          <View style={styles.campo}>
            <TextInput testID="encuentro-descripcion" label="Descripción (opcional)" value={field.value} onChangeText={field.onChange} multiline />
          </View>
        )}
      />

      <Controller
        control={control}
        name="nivel"
        render={({ field }) => (
          <View style={styles.campo}>
            <SegmentedButtons
              value={field.value}
              onValueChange={(valor) => field.onChange(valor as Nivel)}
              buttons={[
                { value: 'PRINCIPIANTE', label: 'Principiante' },
                { value: 'INTERMEDIO', label: 'Intermedio' },
                { value: 'AVANZADO', label: 'Avanzado' },
              ]}
            />
          </View>
        )}
      />

      <Controller
        control={control}
        name="cupoMaximo"
        rules={{ required: true, validate: cupoInvalido }}
        render={({ field }) => (
          <View style={styles.campo}>
            <TextInput
              testID="encuentro-cupo"
              label="Cupo máximo"
              value={field.value}
              onChangeText={field.onChange}
              keyboardType="number-pad"
              error={!!errors.cupoMaximo}
            />
            <HelperText type="error" visible={!!errors.cupoMaximo}>
              El cupo máximo debe ser un número entero de al menos 2.
            </HelperText>
          </View>
        )}
      />

      {!reservaId ? (
        <>
          <Text variant="titleMedium">Fecha y horario</Text>
          <Button testID="encuentro-fecha" mode="outlined" onPress={() => setMostrarSelector('fecha')} style={styles.campo}>
            {fecha.toLocaleDateString()}
          </Button>
          <View style={styles.filaHoras}>
            <Button testID="encuentro-hora-inicio" mode="outlined" onPress={() => setMostrarSelector('inicio')}>
              Desde {horaInicio.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </Button>
            <Button testID="encuentro-hora-fin" mode="outlined" onPress={() => setMostrarSelector('fin')}>
              Hasta {horaFin.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </Button>
          </View>
          {mostrarSelector === 'fecha' ? (
            <DateTimePicker
              value={fecha}
              mode="date"
              minimumDate={new Date()}
              onChange={(_evento, seleccion) => {
                setMostrarSelector(null);
                if (seleccion) {
                  setFecha(seleccion);
                }
              }}
            />
          ) : null}
          {mostrarSelector === 'inicio' ? (
            <DateTimePicker
              value={horaInicio}
              mode="time"
              onChange={(_evento, seleccion) => {
                setMostrarSelector(null);
                if (seleccion) {
                  setHoraInicio(seleccion);
                }
              }}
            />
          ) : null}
          {mostrarSelector === 'fin' ? (
            <DateTimePicker
              value={horaFin}
              mode="time"
              onChange={(_evento, seleccion) => {
                setMostrarSelector(null);
                if (seleccion) {
                  setHoraFin(seleccion);
                }
              }}
            />
          ) : null}
        </>
      ) : null}

      {crear.isError ? (
        <Text variant="bodyMedium" style={styles.mensajeError}>
          {mensajeError(crear.error)}
        </Text>
      ) : null}

      <Button testID="encuentro-guardar" mode="contained" onPress={onSubmit} loading={crear.isPending} disabled={crear.isPending} style={styles.boton}>
        Crear encuentro
      </Button>
    </ScrollView>
  );
}

function combinarFechaYHora(fecha: Date, hora: Date): Date {
  const combinado = new Date(fecha);
  combinado.setHours(hora.getHours(), hora.getMinutes(), 0, 0);
  return combinado;
}

function mensajeError(error: unknown): string {
  if (error instanceof ApiError && error.status === 409) {
    return 'Esa reserva ya tiene un encuentro, o ya no está vigente.';
  }
  if (error instanceof ApiError && error.status === 403) {
    return 'Esa reserva no te pertenece.';
  }
  if (error instanceof ApiError && error.status === 400) {
    return 'Revisá los datos ingresados.';
  }
  return 'No se pudo crear el encuentro. Revisá tu conexión e intentá de nuevo.';
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.lg,
    gap: spacing.xs,
  },
  campo: {
    marginBottom: spacing.sm,
  },
  filaHoras: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  mensajeError: {
    marginBottom: spacing.sm,
  },
  boton: {
    marginTop: spacing.sm,
  },
});
