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
import type { Genero, Nivel, RangoEdad, TipoInvitacion } from './api/types';
import type { MatchesStackParamList } from './MatchesStack';

type RangoEdadFormulario = RangoEdad | 'SIN_RESTRICCION';

interface FormValues {
  titulo: string;
  descripcion: string;
  nivel: Nivel;
  cupoMaximo: string;
  rangoEdad: RangoEdadFormulario;
  edadMinima: string;
  edadMaxima: string;
  genero: Genero;
  tipoInvitacion: TipoInvitacion;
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
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    defaultValues: {
      titulo: '',
      descripcion: '',
      nivel: 'ENTRENAMIENTO',
      cupoMaximo: '4',
      rangoEdad: 'SIN_RESTRICCION',
      edadMinima: '',
      edadMaxima: '',
      genero: 'MIXTO',
      tipoInvitacion: 'ABIERTA',
    },
  });
  const rangoEdadElegido = watch('rangoEdad');

  const onSubmit = handleSubmit(async (valores) => {
    const cupo = Number(valores.cupoMaximo);
    if (!Number.isInteger(cupo) || cupo < 2) {
      return;
    }
    const rangoEdad = valores.rangoEdad === 'SIN_RESTRICCION' ? undefined : valores.rangoEdad;
    const camposAvanzados = {
      rangoEdad,
      edadMinima: rangoEdad === 'PERSONALIZADO' ? Number(valores.edadMinima) : undefined,
      edadMaxima: rangoEdad === 'PERSONALIZADO' ? Number(valores.edadMaxima) : undefined,
      genero: valores.genero,
      tipoInvitacion: valores.tipoInvitacion,
    };
    const datos = reservaId
      ? { titulo: valores.titulo, descripcion: valores.descripcion || undefined, nivel: valores.nivel, cupoMaximo: cupo, reservaId, ...camposAvanzados }
      : {
          titulo: valores.titulo,
          descripcion: valores.descripcion || undefined,
          nivel: valores.nivel,
          cupoMaximo: cupo,
          inicio: combinarFechaYHora(fecha, horaInicio).toISOString(),
          fin: combinarFechaYHora(fecha, horaFin).toISOString(),
          ...camposAvanzados,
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
                { value: 'ENTRENAMIENTO', label: 'Entrenamiento' },
                { value: 'RECREATIVO', label: 'Recreativo' },
                { value: 'COMPETITIVO', label: 'Competitivo' },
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

      <Text variant="titleMedium" style={styles.campo}>
        Rango de edad
      </Text>
      <Controller
        control={control}
        name="rangoEdad"
        render={({ field }) => (
          <View style={styles.campo}>
            <SegmentedButtons
              value={field.value}
              onValueChange={(valor) => field.onChange(valor as RangoEdadFormulario)}
              buttons={[
                { value: 'SIN_RESTRICCION', label: 'Sin restricción' },
                { value: 'INFANTIL', label: 'Infantil' },
                { value: 'JUVENIL', label: 'Juvenil' },
              ]}
            />
            <SegmentedButtons
              value={field.value}
              onValueChange={(valor) => field.onChange(valor as RangoEdadFormulario)}
              buttons={[
                { value: 'LIBRE', label: 'Libre' },
                { value: 'SENIOR', label: 'Senior' },
                { value: 'PERSONALIZADO', label: 'Personalizado' },
              ]}
              style={styles.filaHoras}
            />
          </View>
        )}
      />

      {rangoEdadElegido === 'PERSONALIZADO' ? (
        <View style={styles.filaHoras}>
          <Controller
            control={control}
            name="edadMinima"
            rules={{
              validate: (valor, formValues) => {
                if (formValues.rangoEdad !== 'PERSONALIZADO') {
                  return true;
                }
                const min = Number(valor);
                const max = Number(formValues.edadMaxima);
                return (Number.isInteger(min) && min >= 0 && (!Number.isInteger(max) || min < max)) || 'Edad mínima inválida';
              },
            }}
            render={({ field }) => (
              <AppTextField
                testID="encuentro-edad-minima"
                label="Edad mínima"
                value={field.value}
                onChangeText={field.onChange}
                keyboardType="number-pad"
                error={!!errors.edadMinima}
                style={styles.campoIntegrantes}
              />
            )}
          />
          <Controller
            control={control}
            name="edadMaxima"
            rules={{
              validate: (valor, formValues) => {
                if (formValues.rangoEdad !== 'PERSONALIZADO') {
                  return true;
                }
                const max = Number(valor);
                const min = Number(formValues.edadMinima);
                return (Number.isInteger(max) && max >= 0 && (!Number.isInteger(min) || min < max)) || 'Edad máxima inválida';
              },
            }}
            render={({ field }) => (
              <AppTextField
                testID="encuentro-edad-maxima"
                label="Edad máxima"
                value={field.value}
                onChangeText={field.onChange}
                keyboardType="number-pad"
                error={!!errors.edadMaxima}
                style={styles.campoIntegrantes}
              />
            )}
          />
        </View>
      ) : null}
      {(errors.edadMinima || errors.edadMaxima) ? (
        <Text variant="bodySmall" style={styles.mensajeError} testID="encuentro-edad-error">
          La edad mínima y máxima son obligatorias, y la mínima debe ser menor que la máxima.
        </Text>
      ) : null}

      <Text variant="titleMedium" style={styles.campo}>
        Género
      </Text>
      <Controller
        control={control}
        name="genero"
        render={({ field }) => (
          <View style={styles.campo}>
            <SegmentedButtons
              value={field.value}
              onValueChange={(valor) => field.onChange(valor as Genero)}
              buttons={[
                { value: 'MASCULINO', label: 'Masculino' },
                { value: 'FEMENINO', label: 'Femenino' },
                { value: 'MIXTO', label: 'Mixto' },
              ]}
            />
          </View>
        )}
      />

      <Text variant="titleMedium" style={styles.campo}>
        Tipo de invitación
      </Text>
      <Controller
        control={control}
        name="tipoInvitacion"
        render={({ field }) => (
          <View style={styles.campo}>
            <SegmentedButtons
              value={field.value}
              onValueChange={(valor) => field.onChange(valor as TipoInvitacion)}
              buttons={[
                { value: 'ABIERTA', label: 'Abierta' },
                { value: 'CERRADA', label: 'Cerrada' },
              ]}
            />
          </View>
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
  campoIntegrantes: {
    flex: 1,
  },
  mensajeError: {
    marginBottom: spacing.sm,
  },
  boton: {
    marginTop: spacing.sm,
  },
});
