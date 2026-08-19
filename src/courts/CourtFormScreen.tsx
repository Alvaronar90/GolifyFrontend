import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { useEffect, useRef } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { Button, HelperText, SegmentedButtons, Text, TextInput } from 'react-native-paper';

import { ApiError } from '../shared/api/httpClient';
import { spacing } from '../shared/theme/theme';
import { CIUDADES_DISPONIBLES } from './catalog';
import { useCourt } from './hooks/useCourt';
import { useRegisterCourt } from './hooks/useRegisterCourt';
import { useUpdateCourt } from './hooks/useUpdateCourt';
import type { CourtsStackParamList } from './CourtsStack';

interface FormValues {
  nombre: string;
  descripcion: string;
  direccion: string;
  ciudad: string;
}

/** Formulario compartido registrar/editar (D2 de design.md): `canchaId` ausente = registrar,
 * presente = editar — mismas validaciones y mismo catálogo de ciudad/departamento (D4). */
export function CourtFormScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<CourtsStackParamList, 'CourtForm'>>();
  const { params } = useRoute<RouteProp<CourtsStackParamList, 'CourtForm'>>();
  const canchaId = params.canchaId;

  const canchaExistente = useCourt(canchaId ?? '');
  const registrar = useRegisterCourt();
  const editar = useUpdateCourt(canchaId ?? '');
  const perfilYaCargado = useRef(false);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    defaultValues: { nombre: '', descripcion: '', direccion: '', ciudad: CIUDADES_DISPONIBLES[0].ciudad },
  });

  useEffect(() => {
    if (canchaId && canchaExistente.data?.cancha && !perfilYaCargado.current) {
      const cancha = canchaExistente.data.cancha;
      reset({
        nombre: cancha.nombre,
        descripcion: cancha.descripcion ?? '',
        direccion: cancha.direccion,
        ciudad: cancha.ciudad,
      });
      perfilYaCargado.current = true;
    }
  }, [canchaId, canchaExistente.data, reset]);

  if (canchaId && canchaExistente.isLoading) {
    return (
      <View style={styles.centro} testID="cancha-form-cargando">
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (canchaId && !canchaExistente.data?.disponible) {
    return (
      <View style={styles.centro}>
        <Text variant="bodyMedium">Esta cancha ya no existe.</Text>
      </View>
    );
  }

  const mutacion = canchaId ? editar : registrar;

  const onSubmit = handleSubmit(async (valores) => {
    const opcion = CIUDADES_DISPONIBLES.find((c) => c.ciudad === valores.ciudad) ?? CIUDADES_DISPONIBLES[0];
    try {
      await mutacion.mutateAsync({
        nombre: valores.nombre,
        descripcion: valores.descripcion || undefined,
        direccion: valores.direccion,
        ciudad: opcion.ciudad,
        departamento: opcion.departamento,
      });
      navigation.goBack();
    } catch {
      // El error ya queda reflejado en mutacion.error, mostrado más abajo.
    }
  });

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text variant="headlineSmall" style={styles.titulo}>
        {canchaId ? 'Editar cancha' : 'Registrar cancha'}
      </Text>

      <Controller
        control={control}
        name="nombre"
        rules={{ required: true }}
        render={({ field }) => (
          <View style={styles.campo}>
            <TextInput
              testID="cancha-form-nombre"
              label="Nombre"
              value={field.value}
              onChangeText={field.onChange}
              error={!!errors.nombre}
            />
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
            <TextInput testID="cancha-form-descripcion" label="Descripción" value={field.value} onChangeText={field.onChange} multiline />
          </View>
        )}
      />

      <Controller
        control={control}
        name="direccion"
        rules={{ required: true }}
        render={({ field }) => (
          <View style={styles.campo}>
            <TextInput
              testID="cancha-form-direccion"
              label="Dirección"
              value={field.value}
              onChangeText={field.onChange}
              error={!!errors.direccion}
            />
            <HelperText type="error" visible={!!errors.direccion}>
              La dirección es obligatoria.
            </HelperText>
          </View>
        )}
      />

      <Controller
        control={control}
        name="ciudad"
        render={({ field }) => (
          <View style={styles.campo}>
            <SegmentedButtons
              value={field.value}
              onValueChange={field.onChange}
              buttons={CIUDADES_DISPONIBLES.map((opcion) => ({ value: opcion.ciudad, label: opcion.ciudad }))}
            />
          </View>
        )}
      />

      {mutacion.isError ? (
        <Text variant="bodyMedium" style={styles.mensajeError}>
          {mensajeError(mutacion.error)}
        </Text>
      ) : null}

      <Button
        testID="cancha-form-guardar"
        mode="contained"
        onPress={onSubmit}
        loading={mutacion.isPending}
        disabled={mutacion.isPending}
        style={styles.boton}
      >
        Guardar
      </Button>
    </ScrollView>
  );
}

function mensajeError(error: unknown): string {
  if (error instanceof ApiError && error.status === 403) {
    return 'No tenés permiso para editar esta cancha.';
  }
  if (error instanceof ApiError && error.status === 404) {
    return 'Esta cancha ya no existe.';
  }
  return 'No se pudo guardar la cancha. Revisá tu conexión e intentá de nuevo.';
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
