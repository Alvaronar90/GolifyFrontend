import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { useEffect, useRef, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { ScrollView, StyleSheet } from 'react-native';
import { Dialog, HelperText, Text } from 'react-native-paper';

import { ApiError } from '../shared/api/httpClient';
import { AppButton } from '../shared/components/Button';
import { AppModal } from '../shared/components/AppModal';
import { AppTextField } from '../shared/components/Input';
import { EmptyState } from '../shared/components/EmptyState';
import { LoadingState } from '../shared/components/LoadingState';
import { UbicacionSelect, type UbicacionValue } from '../locations/components/UbicacionSelect';
import { spacing } from '../shared/theme/theme';
import {
  HorarioAtencionEditor,
  horarioDesdeLista,
  horarioTieneRangoInvalido,
  horarioVacio,
  listaDesdeHorario,
  type HorarioSemanal,
} from './components/HorarioAtencionEditor';
import { useCourt } from './hooks/useCourt';
import { useRegisterCourt } from './hooks/useRegisterCourt';
import { useUpdateCourt } from './hooks/useUpdateCourt';
import type { CourtsStackParamList } from './CourtsStack';

interface FormValues {
  nombre: string;
  descripcion: string;
  direccion: string;
  departamentoId: number | null;
  municipioId: number | null;
}

/** Formulario compartido registrar/editar (D2 de design.md): `canchaId` ausente = registrar,
 * presente = editar — mismas validaciones y mismo selector de ubicación estructurada
 * (`UbicacionSelect`, integrado con `useWatch`+`setValue`, mismo patrón que `RegistroScreen`). */
export function CourtFormScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<CourtsStackParamList, 'CourtForm'>>();
  const { params } = useRoute<RouteProp<CourtsStackParamList, 'CourtForm'>>();
  const canchaId = params.canchaId;

  const canchaExistente = useCourt(canchaId ?? '');
  const registrar = useRegisterCourt();
  const editar = useUpdateCourt(canchaId ?? '');
  const perfilYaCargado = useRef(false);
  const [horario, setHorario] = useState<HorarioSemanal>(horarioVacio());
  const [horarioInvalido, setHorarioInvalido] = useState(false);
  const [mostrarCreada, setMostrarCreada] = useState(false);

  const {
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    defaultValues: { nombre: '', descripcion: '', direccion: '', departamentoId: null, municipioId: null },
  });

  const departamentoId = useWatch({ control, name: 'departamentoId' });
  const municipioId = useWatch({ control, name: 'municipioId' });

  useEffect(() => {
    if (canchaId && canchaExistente.data?.cancha && !perfilYaCargado.current) {
      const cancha = canchaExistente.data.cancha;
      reset({
        nombre: cancha.nombre,
        descripcion: cancha.descripcion ?? '',
        direccion: cancha.direccion,
        departamentoId: cancha.departamentoId,
        municipioId: cancha.municipioId,
      });
      setHorario(horarioDesdeLista(cancha.horarioAtencion));
      perfilYaCargado.current = true;
    }
  }, [canchaId, canchaExistente.data, reset]);

  if (canchaId && canchaExistente.isLoading) {
    return <LoadingState testID="cancha-form-cargando" />;
  }

  if (canchaId && !canchaExistente.data?.disponible) {
    return <EmptyState message="Esta cancha ya no existe." />;
  }

  const mutacion = canchaId ? editar : registrar;

  const onSubmit = handleSubmit(async (valores) => {
    if (valores.departamentoId == null || valores.municipioId == null) {
      return;
    }
    if (horarioTieneRangoInvalido(horario)) {
      setHorarioInvalido(true);
      return;
    }
    setHorarioInvalido(false);
    try {
      await mutacion.mutateAsync({
        nombre: valores.nombre,
        descripcion: valores.descripcion || undefined,
        direccion: valores.direccion,
        departamentoId: valores.departamentoId,
        municipioId: valores.municipioId,
        horarioAtencion: listaDesdeHorario(horario),
      });
      if (canchaId) {
        navigation.goBack();
      } else {
        setMostrarCreada(true);
      }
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
          <AppTextField
            testID="cancha-form-nombre"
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
            testID="cancha-form-descripcion"
            label="Descripción"
            value={field.value}
            onChangeText={field.onChange}
            multiline
          />
        )}
      />

      <Controller
        control={control}
        name="direccion"
        rules={{ required: true }}
        render={({ field }) => (
          <AppTextField
            testID="cancha-form-direccion"
            label="Dirección"
            value={field.value}
            onChangeText={field.onChange}
            error={!!errors.direccion}
            helperText={errors.direccion ? 'La dirección es obligatoria.' : undefined}
          />
        )}
      />

      <Controller control={control} name="departamentoId" rules={{ required: true }} render={() => <></>} />
      <Controller control={control} name="municipioId" rules={{ required: true }} render={() => <></>} />
      <UbicacionSelect
        value={{ departamentoId, municipioId }}
        onChange={(valor: UbicacionValue) => {
          setValue('departamentoId', valor.departamentoId, { shouldValidate: true });
          setValue('municipioId', valor.municipioId, { shouldValidate: true });
        }}
      />
      {errors.departamentoId || errors.municipioId ? (
        <HelperText type="error" visible testID="cancha-form-ubicacion-error">
          Seleccioná departamento y municipio.
        </HelperText>
      ) : null}

      <HorarioAtencionEditor value={horario} onChange={setHorario} />
      {horarioInvalido ? (
        <HelperText type="error" visible testID="cancha-form-horario-error">
          Revisá los horarios: la hora de inicio debe ser anterior a la de fin.
        </HelperText>
      ) : null}

      {mutacion.isError ? (
        <Text variant="bodyMedium" style={styles.mensajeError}>
          {mensajeError(mutacion.error)}
        </Text>
      ) : null}

      <AppButton
        variant="primary"
        testID="cancha-form-guardar"
        onPress={onSubmit}
        loading={mutacion.isPending}
        disabled={mutacion.isPending}
        style={styles.boton}
      >
        Guardar
      </AppButton>

      <AppModal
        visible={mostrarCreada}
        onDismiss={() => {
          setMostrarCreada(false);
          navigation.goBack();
        }}
        testID="cancha-form-creada-modal"
      >
        <Dialog.Title>Cancha creada</Dialog.Title>
        <Dialog.Content>
          <Text variant="bodyMedium">
            Tu cancha fue creada y quedó pendiente de activación. Solicitá la activación desde el panel de tus
            canchas.
          </Text>
        </Dialog.Content>
        <Dialog.Actions>
          <AppButton
            variant="primary"
            testID="cancha-form-creada-modal-boton"
            onPress={() => {
              setMostrarCreada(false);
              navigation.goBack();
            }}
          >
            Entendido
          </AppButton>
        </Dialog.Actions>
      </AppModal>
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
  titulo: {
    marginBottom: spacing.md,
  },
  mensajeError: {
    marginBottom: spacing.sm,
  },
  boton: {
    marginTop: spacing.sm,
  },
});
