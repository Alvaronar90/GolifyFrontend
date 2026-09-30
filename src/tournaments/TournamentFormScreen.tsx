import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { useEffect, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { ScrollView, StyleSheet, View } from 'react-native';
import { HelperText, SegmentedButtons, Text } from 'react-native-paper';

import { UbicacionSelect } from '../locations/components/UbicacionSelect';
import { useUbicacionFormulario } from '../players/hooks/useUbicacionFormulario';
import { CampoFecha } from '../shared/components/CampoFecha';
import { ApiError } from '../shared/api/httpClient';
import { AppButton } from '../shared/components/Button';
import { AppTextField } from '../shared/components/Input';
import { EmptyState } from '../shared/components/EmptyState';
import { LoadingState } from '../shared/components/LoadingState';
import { spacing } from '../shared/theme/theme';
import { useCreateTournament } from './hooks/useCreateTournament';
import { useTournament } from './hooks/useTournament';
import { useUpdateTournament } from './hooks/useUpdateTournament';
import type { CategoriaTorneo } from './api/types';
import type { TournamentsStackParamList } from './TournamentsStack';

interface FormValues {
  nombre: string;
  descripcion: string;
  cupoMaximoEquipos: string;
  categoria: CategoriaTorneo;
}

const ETIQUETA_FORMATO: Record<string, string> = {
  ELIMINACION_SIMPLE: 'Eliminación simple',
  TODOS_CONTRA_TODOS: 'Todos contra todos',
};

const CATEGORIAS: { value: CategoriaTorneo; label: string }[] = [
  { value: 'ENTRENAMIENTO', label: 'Entrenamiento' },
  { value: 'RECREATIVO', label: 'Recreativo' },
  { value: 'COMPETITIVO', label: 'Competitivo' },
];

/** Mismo patrón de creación/edición compartida que TeamFormScreen (D3 de design.md), con dos
 * campos propios de torneo: fecha de inicio y cupo máximo de equipos. */
export function TournamentFormScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<TournamentsStackParamList, 'TournamentForm'>>();
  const { params } = useRoute<RouteProp<TournamentsStackParamList, 'TournamentForm'>>();
  const tournamentId = params.tournamentId;

  const torneoExistente = useTournament(tournamentId ?? '');
  const crear = useCreateTournament();
  const editar = useUpdateTournament(tournamentId ?? '');
  const torneoYaCargado = useRef(false);
  const ubicacion = useUbicacionFormulario(torneoExistente.data?.torneo, !!tournamentId);
  const [ubicacionFaltante, setUbicacionFaltante] = useState(false);

  const [fechaInicio, setFechaInicio] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d;
  });

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    defaultValues: {
      nombre: '',
      descripcion: '',
      cupoMaximoEquipos: '4',
      categoria: 'RECREATIVO',
    },
  });

  const [formato, setFormato] = useState<string>('');
  const [formatoNoElegido, setFormatoNoElegido] = useState(false);

  useEffect(() => {
    if (tournamentId && torneoExistente.data?.torneo && !torneoYaCargado.current) {
      const { torneo } = torneoExistente.data;
      reset({
        nombre: torneo.nombre,
        descripcion: torneo.descripcion ?? '',
        cupoMaximoEquipos: String(torneo.cupoMaximoEquipos),
        categoria: torneo.categoria,
      });
      setFechaInicio(new Date(torneo.fechaInicio));
      setFormato(torneo.formato);
      torneoYaCargado.current = true;
    }
  }, [tournamentId, torneoExistente.data, reset]);

  if (tournamentId && torneoExistente.isLoading) {
    return <LoadingState testID="torneo-form-cargando" />;
  }

  if (tournamentId && !torneoExistente.data?.disponible) {
    return <EmptyState message="Este torneo ya no existe." />;
  }

  const mutacion = tournamentId ? editar : crear;

  const cupoInvalido = (valor: string) => {
    const numero = Number(valor);
    return Number.isInteger(numero) && numero >= 2;
  };

  const onSubmit = handleSubmit(async (valores) => {
    const cupo = Number(valores.cupoMaximoEquipos);
    if (!Number.isInteger(cupo) || cupo < 2) {
      return;
    }
    if (!formato) {
      setFormatoNoElegido(true);
      return;
    }
    setFormatoNoElegido(false);
    if (!ubicacion.texto) {
      setUbicacionFaltante(true);
      return;
    }
    // Sin re-chequeo de "fecha pasada" acá: el DateTimePicker de fechaInicio ya tiene
    // minimumDate={new Date()}, así que no hay forma de llegar hasta acá con una fecha pasada a
    // través de la UI — validar de nuevo sería validar un estado inalcanzable.
    try {
      const torneo = await mutacion.mutateAsync({
        nombre: valores.nombre,
        descripcion: valores.descripcion || undefined,
        ciudad: ubicacion.texto.ciudad,
        departamento: ubicacion.texto.departamento,
        fechaInicio: fechaInicio.toISOString(),
        cupoMaximoEquipos: cupo,
        formato: formato as 'ELIMINACION_SIMPLE' | 'TODOS_CONTRA_TODOS',
        categoria: valores.categoria,
      });
      if (tournamentId) {
        navigation.goBack();
      } else {
        navigation.replace('TournamentDetail', { tournamentId: torneo.id });
      }
    } catch {
      // El error ya queda reflejado en mutacion.error, mostrado más abajo.
    }
  });

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text variant="headlineSmall" style={styles.titulo}>
        {tournamentId ? 'Editar torneo' : 'Crear torneo'}
      </Text>

      <Controller
        control={control}
        name="nombre"
        rules={{ required: true }}
        render={({ field }) => (
          <AppTextField
            testID="torneo-form-nombre"
            label="Nombre"
            value={field.value}
            onChangeText={field.onChange}
            error={!!errors.nombre}
            helperText={errors.nombre ? 'El nombre es obligatorio.' : undefined}
          />
        )}
      />

      <Controller
        control={control}
        name="descripcion"
        render={({ field }) => (
          <AppTextField
            testID="torneo-form-descripcion"
            label="Descripción"
            value={field.value}
            onChangeText={field.onChange}
            multiline
          />
        )}
      />

      <Text variant="titleSmall">Ubicación</Text>
      <UbicacionSelect
        value={ubicacion.ubicacion}
        onChange={(valor) => {
          ubicacion.setUbicacion(valor);
          setUbicacionFaltante(false);
        }}
      />
      <HelperText type="error" visible={ubicacionFaltante} testID="torneo-form-ubicacion-error">
        Elegí el departamento y el municipio.
      </HelperText>

      <Text variant="titleMedium">Fecha de inicio</Text>
      <CampoFecha
        testID="torneo-form-fecha"
        modo="date"
        valor={fechaInicio}
        onCambiar={setFechaInicio}
        etiquetaVacia="Seleccionar fecha"
        minimumDate={new Date()}
        style={styles.campo}
      />

      <Text variant="titleMedium">Formato</Text>
      {tournamentId ? (
        <Text testID="torneo-form-formato-lectura" variant="bodyMedium" style={styles.campo}>
          {ETIQUETA_FORMATO[formato] ?? formato}
        </Text>
      ) : (
        <>
          <SegmentedButtons
            value={formato}
            onValueChange={(valor) => {
              setFormato(valor);
              setFormatoNoElegido(false);
            }}
            buttons={[
              { value: 'ELIMINACION_SIMPLE', label: ETIQUETA_FORMATO.ELIMINACION_SIMPLE },
              { value: 'TODOS_CONTRA_TODOS', label: ETIQUETA_FORMATO.TODOS_CONTRA_TODOS },
            ]}
            style={styles.campo}
          />
          <HelperText type="error" visible={formatoNoElegido}>
            Elegí un formato para el torneo.
          </HelperText>
        </>
      )}

      <Text variant="titleMedium">Categoría</Text>
      <Controller
        control={control}
        name="categoria"
        render={({ field }) => (
          <View style={styles.campo} testID="torneo-form-categoria">
            <SegmentedButtons value={field.value} onValueChange={field.onChange} buttons={CATEGORIAS} />
          </View>
        )}
      />

      <Controller
        control={control}
        name="cupoMaximoEquipos"
        rules={{ required: true, validate: cupoInvalido }}
        render={({ field }) => (
          <AppTextField
            testID="torneo-form-cupo"
            label="Cupo máximo de equipos"
            value={field.value}
            onChangeText={field.onChange}
            keyboardType="number-pad"
            error={!!errors.cupoMaximoEquipos}
            helperText={
              errors.cupoMaximoEquipos ? 'El cupo máximo debe ser un número entero de al menos 2.' : undefined
            }
          />
        )}
      />

      {mutacion.isError ? (
        <Text variant="bodyMedium" style={styles.mensajeError}>
          {mensajeError(mutacion.error)}
        </Text>
      ) : null}

      <AppButton
        variant="primary"
        testID="torneo-form-guardar"
        onPress={onSubmit}
        loading={mutacion.isPending}
        disabled={mutacion.isPending}
        style={styles.boton}
      >
        Guardar
      </AppButton>
    </ScrollView>
  );
}

function mensajeError(error: unknown): string {
  if (error instanceof ApiError && error.status === 403) {
    return 'Necesitás ser Premium o dueño de cancha para crear o editar torneos.';
  }
  if (error instanceof ApiError && error.status === 409) {
    return 'El cupo no puede ser menor a los equipos ya inscritos, o el torneo ya no admite ediciones.';
  }
  return 'No se pudo guardar el torneo. Revisá tu conexión e intentá de nuevo.';
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.lg,
    gap: spacing.sm,
  },
  titulo: {
    marginBottom: spacing.md,
  },
  campo: {
    marginBottom: spacing.xs,
  },
  mensajeError: {
    marginBottom: spacing.sm,
  },
  boton: {
    marginTop: spacing.sm,
  },
});
