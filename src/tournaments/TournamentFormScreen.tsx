import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import DateTimePicker from '@react-native-community/datetimepicker';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { useEffect, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { Button, HelperText, SegmentedButtons, Text, TextInput } from 'react-native-paper';

import { CIUDADES_DISPONIBLES } from '../courts/catalog';
import { ApiError } from '../shared/api/httpClient';
import { spacing } from '../shared/theme/theme';
import { useCreateTournament } from './hooks/useCreateTournament';
import { useTournament } from './hooks/useTournament';
import { useUpdateTournament } from './hooks/useUpdateTournament';
import type { TournamentsStackParamList } from './TournamentsStack';

interface FormValues {
  nombre: string;
  descripcion: string;
  ciudad: string;
  cupoMaximoEquipos: string;
}

const ETIQUETA_FORMATO: Record<string, string> = {
  ELIMINACION_SIMPLE: 'Eliminación simple',
  TODOS_CONTRA_TODOS: 'Todos contra todos',
};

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

  const [fechaInicio, setFechaInicio] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d;
  });
  const [mostrarSelectorFecha, setMostrarSelectorFecha] = useState(false);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({ defaultValues: { nombre: '', descripcion: '', ciudad: CIUDADES_DISPONIBLES[0].ciudad, cupoMaximoEquipos: '4' } });

  const [formato, setFormato] = useState<string>('');
  const [formatoNoElegido, setFormatoNoElegido] = useState(false);

  useEffect(() => {
    if (tournamentId && torneoExistente.data?.torneo && !torneoYaCargado.current) {
      const { torneo } = torneoExistente.data;
      reset({
        nombre: torneo.nombre,
        descripcion: torneo.descripcion ?? '',
        ciudad: torneo.ciudad,
        cupoMaximoEquipos: String(torneo.cupoMaximoEquipos),
      });
      setFechaInicio(new Date(torneo.fechaInicio));
      setFormato(torneo.formato);
      torneoYaCargado.current = true;
    }
  }, [tournamentId, torneoExistente.data, reset]);

  if (tournamentId && torneoExistente.isLoading) {
    return (
      <View style={styles.centro} testID="torneo-form-cargando">
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (tournamentId && !torneoExistente.data?.disponible) {
    return (
      <View style={styles.centro}>
        <Text variant="bodyMedium">Este torneo ya no existe.</Text>
      </View>
    );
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
    // Sin re-chequeo de "fecha pasada" acá: el DateTimePicker de fechaInicio ya tiene
    // minimumDate={new Date()}, así que no hay forma de llegar hasta acá con una fecha pasada a
    // través de la UI — validar de nuevo sería validar un estado inalcanzable.
    const opcion = CIUDADES_DISPONIBLES.find((c) => c.ciudad === valores.ciudad) ?? CIUDADES_DISPONIBLES[0];
    try {
      const torneo = await mutacion.mutateAsync({
        nombre: valores.nombre,
        descripcion: valores.descripcion || undefined,
        ciudad: opcion.ciudad,
        departamento: opcion.departamento,
        fechaInicio: fechaInicio.toISOString(),
        cupoMaximoEquipos: cupo,
        formato: formato as 'ELIMINACION_SIMPLE' | 'TODOS_CONTRA_TODOS',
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
          <View style={styles.campo}>
            <TextInput testID="torneo-form-nombre" label="Nombre" value={field.value} onChangeText={field.onChange} error={!!errors.nombre} />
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
            <TextInput testID="torneo-form-descripcion" label="Descripción" value={field.value} onChangeText={field.onChange} multiline />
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

      <Text variant="titleMedium">Fecha de inicio</Text>
      <Button testID="torneo-form-fecha" mode="outlined" onPress={() => setMostrarSelectorFecha(true)} style={styles.campo}>
        {fechaInicio.toLocaleDateString()}
      </Button>
      {mostrarSelectorFecha ? (
        <DateTimePicker
          value={fechaInicio}
          mode="date"
          minimumDate={new Date()}
          onChange={(_evento, seleccion) => {
            setMostrarSelectorFecha(false);
            if (seleccion) {
              setFechaInicio(seleccion);
            }
          }}
        />
      ) : null}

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

      <Controller
        control={control}
        name="cupoMaximoEquipos"
        rules={{ required: true, validate: cupoInvalido }}
        render={({ field }) => (
          <View style={styles.campo}>
            <TextInput
              testID="torneo-form-cupo"
              label="Cupo máximo de equipos"
              value={field.value}
              onChangeText={field.onChange}
              keyboardType="number-pad"
              error={!!errors.cupoMaximoEquipos}
            />
            <HelperText type="error" visible={!!errors.cupoMaximoEquipos}>
              El cupo máximo debe ser un número entero de al menos 2.
            </HelperText>
          </View>
        )}
      />

      {mutacion.isError ? (
        <Text variant="bodyMedium" style={styles.mensajeError}>
          {mensajeError(mutacion.error)}
        </Text>
      ) : null}

      <Button testID="torneo-form-guardar" mode="contained" onPress={onSubmit} loading={mutacion.isPending} disabled={mutacion.isPending} style={styles.boton}>
        Guardar
      </Button>
    </ScrollView>
  );
}

function mensajeError(error: unknown): string {
  if (error instanceof ApiError && error.status === 403) {
    return 'Necesitás Premium para crear o editar torneos.';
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
