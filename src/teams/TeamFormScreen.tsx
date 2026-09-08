import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { useEffect, useRef } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SegmentedButtons, Text } from 'react-native-paper';

import { CIUDADES_DISPONIBLES } from '../shared/catalog';
import { ApiError } from '../shared/api/httpClient';
import { AppButton } from '../shared/components/Button';
import { AppTextField } from '../shared/components/Input';
import { EmptyState } from '../shared/components/EmptyState';
import { LoadingState } from '../shared/components/LoadingState';
import { spacing } from '../shared/theme/theme';
import { useCreateTeam } from './hooks/useCreateTeam';
import { useTeam } from './hooks/useTeam';
import { useUpdateTeam } from './hooks/useUpdateTeam';
import type { CategoriaEquipo } from './api/types';
import type { TeamsStackParamList } from './TeamsStack';

const CATEGORIAS: { value: CategoriaEquipo; label: string }[] = [
  { value: 'ENTRENAMIENTO', label: 'Entrenamiento' },
  { value: 'RECREATIVO', label: 'Recreativo' },
  { value: 'COMPETITIVO', label: 'Competitivo' },
];

interface FormValues {
  nombre: string;
  descripcion: string;
  ciudad: string;
  categoria: CategoriaEquipo;
}

/** Formulario compartido crear/editar (D2 de design.md, mismo patrón que CourtFormScreen):
 * `teamId` ausente = crear, presente = editar — mismo catálogo de ciudad/departamento que courts. */
export function TeamFormScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<TeamsStackParamList, 'TeamForm'>>();
  const { params } = useRoute<RouteProp<TeamsStackParamList, 'TeamForm'>>();
  const teamId = params.teamId;

  const equipoExistente = useTeam(teamId ?? '');
  const crear = useCreateTeam();
  const editar = useUpdateTeam(teamId ?? '');
  const equipoYaCargado = useRef(false);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    defaultValues: { nombre: '', descripcion: '', ciudad: CIUDADES_DISPONIBLES[0].ciudad, categoria: 'RECREATIVO' },
  });

  useEffect(() => {
    if (teamId && equipoExistente.data?.equipo && !equipoYaCargado.current) {
      const { equipo } = equipoExistente.data;
      reset({
        nombre: equipo.equipo.nombre,
        descripcion: equipo.equipo.descripcion ?? '',
        ciudad: equipo.equipo.ciudad,
        categoria: equipo.equipo.categoria,
      });
      equipoYaCargado.current = true;
    }
  }, [teamId, equipoExistente.data, reset]);

  if (teamId && equipoExistente.isLoading) {
    return <LoadingState testID="equipo-form-cargando" />;
  }

  if (teamId && !equipoExistente.data?.disponible) {
    return <EmptyState message="Este equipo ya no existe." />;
  }

  const mutacion = teamId ? editar : crear;

  const onSubmit = handleSubmit(async (valores) => {
    const opcion = CIUDADES_DISPONIBLES.find((c) => c.ciudad === valores.ciudad) ?? CIUDADES_DISPONIBLES[0];
    try {
      const equipo = await mutacion.mutateAsync({
        nombre: valores.nombre,
        descripcion: valores.descripcion || undefined,
        ciudad: opcion.ciudad,
        departamento: opcion.departamento,
        categoria: valores.categoria,
      });
      if (teamId) {
        navigation.goBack();
      } else {
        navigation.replace('TeamDetail', { teamId: equipo.id });
      }
    } catch {
      // El error ya queda reflejado en mutacion.error, mostrado más abajo.
    }
  });

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text variant="headlineSmall" style={styles.titulo}>
        {teamId ? 'Editar equipo' : 'Crear equipo'}
      </Text>

      <Controller
        control={control}
        name="nombre"
        rules={{ required: true }}
        render={({ field }) => (
          <AppTextField
            testID="equipo-form-nombre"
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
            testID="equipo-form-descripcion"
            label="Descripción"
            value={field.value}
            onChangeText={field.onChange}
            multiline
          />
        )}
      />

      <Controller
        control={control}
        name="ciudad"
        render={({ field }) => (
          <View style={styles.campo}>
            <SegmentedButtons value={field.value} onValueChange={field.onChange} buttons={CIUDADES_DISPONIBLES.map((opcion) => ({ value: opcion.ciudad, label: opcion.ciudad }))} />
          </View>
        )}
      />

      <Text variant="titleSmall" style={styles.etiquetaCategoria}>
        Categoría
      </Text>
      <Controller
        control={control}
        name="categoria"
        render={({ field }) => (
          <View style={styles.campo} testID="equipo-form-categoria">
            <SegmentedButtons value={field.value} onValueChange={field.onChange} buttons={CATEGORIAS} />
          </View>
        )}
      />

      {mutacion.isError ? (
        <Text variant="bodyMedium" style={styles.mensajeError}>
          {mensajeError(mutacion.error)}
        </Text>
      ) : null}

      <AppButton
        variant="primary"
        testID="equipo-form-guardar"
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
    return 'Necesitás Premium para crear o editar equipos.';
  }
  if (error instanceof ApiError && error.status === 409) {
    return 'Este equipo ya no está activo.';
  }
  return 'No se pudo guardar el equipo. Revisá tu conexión e intentá de nuevo.';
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
  etiquetaCategoria: {
    marginTop: spacing.xs,
  },
  mensajeError: {
    marginBottom: spacing.sm,
  },
  boton: {
    marginTop: spacing.sm,
  },
});
