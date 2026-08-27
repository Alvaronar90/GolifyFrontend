import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SegmentedButtons, Text } from 'react-native-paper';

import { CampoFecha } from '../shared/components/CampoFecha';
import { ApiError } from '../shared/api/httpClient';
import { AppButton } from '../shared/components/Button';
import { AppTextField } from '../shared/components/Input';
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
          <AppTextField
            testID="encuentro-titulo"
            label="Título"
            value={field.value}
            onChangeText={field.onChange}
            error={!!errors.titulo}
            helperText={errors.titulo ? 'El título es obligatorio.' : undefined}
          />
        )}
      />

      <Controller
        control={control}
        name="descripcion"
        render={({ field }) => (
          <AppTextField
            testID="encuentro-descripcion"
            label="Descripción (opcional)"
            value={field.value}
            onChangeText={field.onChange}
            multiline
          />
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
          <AppTextField
            testID="encuentro-cupo"
            label="Cupo máximo"
            value={field.value}
            onChangeText={field.onChange}
            keyboardType="number-pad"
            error={!!errors.cupoMaximo}
            helperText={errors.cupoMaximo ? 'El cupo máximo debe ser un número entero de al menos 2.' : undefined}
          />
        )}
      />

      {!reservaId ? (
        <>
          <Text variant="titleMedium">Fecha y horario</Text>
          <CampoFecha
            testID="encuentro-fecha"
            modo="date"
            valor={fecha}
            onCambiar={setFecha}
            etiquetaVacia="Seleccionar fecha"
            minimumDate={new Date()}
            style={styles.campo}
          />
          <View style={styles.filaHoras}>
            <CampoFecha
              testID="encuentro-hora-inicio"
              modo="time"
              valor={horaInicio}
              onCambiar={setHoraInicio}
              etiquetaVacia="Desde"
              prefijo="Desde"
            />
            <CampoFecha testID="encuentro-hora-fin" modo="time" valor={horaFin} onCambiar={setHoraFin} etiquetaVacia="Hasta" prefijo="Hasta" />
          </View>
        </>
      ) : null}

      {crear.isError ? (
        <Text variant="bodyMedium" style={styles.mensajeError}>
          {mensajeError(crear.error)}
        </Text>
      ) : null}

      <AppButton
        variant="primary"
        testID="encuentro-guardar"
        onPress={onSubmit}
        loading={crear.isPending}
        disabled={crear.isPending}
        style={styles.boton}
      >
        Crear encuentro
      </AppButton>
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
