import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { useEffect, useRef } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { Button, HelperText, SegmentedButtons, Text, TextInput } from 'react-native-paper';

import { CIUDADES_DISPONIBLES } from '../courts/catalog';
import { ApiError } from '../shared/api/httpClient';
import { spacing } from '../shared/theme/theme';
import { useCreateTeam } from './hooks/useCreateTeam';
import { useTeam } from './hooks/useTeam';
import { useUpdateTeam } from './hooks/useUpdateTeam';
import type { TeamsStackParamList } from './TeamsStack';

interface FormValues {
  nombre: string;
  descripcion: string;
  ciudad: string;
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
  } = useForm<FormValues>({ defaultValues: { nombre: '', descripcion: '', ciudad: CIUDADES_DISPONIBLES[0].ciudad } });

  useEffect(() => {
    if (teamId && equipoExistente.data?.equipo && !equipoYaCargado.current) {
      const { equipo } = equipoExistente.data;
      reset({
        nombre: equipo.equipo.nombre,
        descripcion: equipo.equipo.descripcion ?? '',
        ciudad: equipo.equipo.ciudad,
      });
      equipoYaCargado.current = true;
    }
  }, [teamId, equipoExistente.data, reset]);

  if (teamId && equipoExistente.isLoading) {
    return (
      <View style={styles.centro} testID="equipo-form-cargando">
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (teamId && !equipoExistente.data?.disponible) {
    return (
      <View style={styles.centro}>
        <Text variant="bodyMedium">Este equipo ya no existe.</Text>
      </View>
    );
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
          <View style={styles.campo}>
            <TextInput testID="equipo-form-nombre" label="Nombre" value={field.value} onChangeText={field.onChange} error={!!errors.nombre} />
            <HelperText type="error" visible={!!errors.nombre}>
              El nombre es obligatorio.
            </HelperText>
          </View>
        )}
      />

      <Controller
        control={control}
        name="descripcion"
        render={({ field }) => (
          <View style={styles.campo}>
            <TextInput testID="equipo-form-descripcion" label="Descripción" value={field.value} onChangeText={field.onChange} multiline />
          </View>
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

      {mutacion.isError ? (
        <Text variant="bodyMedium" style={styles.mensajeError}>
          {mensajeError(mutacion.error)}
        </Text>
      ) : null}

      <Button testID="equipo-form-guardar" mode="contained" onPress={onSubmit} loading={mutacion.isPending} disabled={mutacion.isPending} style={styles.boton}>
        Guardar
      </Button>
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
  centro: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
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
