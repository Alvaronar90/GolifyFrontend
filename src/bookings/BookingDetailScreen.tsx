import { NavigationProp, ParamListBase, RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { Button, HelperText, SegmentedButtons, Text, TextInput } from 'react-native-paper';

import type { CourtsStackParamList } from '../courts/CourtsStack';
import { ApiError } from '../shared/api/httpClient';
import { spacing } from '../shared/theme/theme';
import { useBooking } from './hooks/useBooking';
import { useCancelBooking } from './hooks/useCancelBooking';
import { useDeclarePaymentProof } from './hooks/useDeclarePaymentProof';
import { usePaymentMethods } from './hooks/usePaymentMethods';
import type { MedioDePago } from './api/types';

const DOS_HORAS_MS = 2 * 60 * 60 * 1000;

interface FormularioPago {
  medioPago: MedioDePago;
  referencia: string;
}

/** Detalle, pago (D3 de design.md: countdown calculado al render, sin timer) y cancelación
 * (confirmación inline, no un Dialog/Portal — más simple de testear y suficiente para una
 * confirmación de un paso). */
export function BookingDetailScreen() {
  // Sin genérico: además de navegar dentro de CourtsStack, esta pantalla navega fuera de él (a la
  // tab "Encuentros") para crear un encuentro desde la reserva — mismo patrón que
  // CourtDetailScreen → tab "Perfil".
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const { params } = useRoute<RouteProp<CourtsStackParamList, 'BookingDetail'>>();
  const reservaQuery = useBooking(params.reservaId);
  const cancelar = useCancelBooking(params.reservaId);
  const [confirmandoCancelacion, setConfirmandoCancelacion] = useState(false);
  // Calculado en el onPress de "Cancelar reserva" (evento, no render) — Date.now() es impuro y
  // React lo prohíbe durante el render, incluso dentro de un useMemo (D3 de design.md). puedePagar
  // y minutosRestantes, en cambio, se calculan en useBooking a partir del momento del fetch, no
  // del render, por la misma razón (ver ese hook).
  const [seríaTardia, setSeríaTardia] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<FormularioPago>({ defaultValues: { medioPago: 'NEQUI', referencia: '' } });

  const reserva = reservaQuery.data?.reserva ?? null;
  const puedePagar = reservaQuery.data?.puedePagar ?? false;
  const minutosRestantes = reservaQuery.data?.minutosRestantes ?? 0;

  if (reservaQuery.isLoading) {
    return (
      <View style={styles.centro} testID="reserva-cargando">
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (reservaQuery.isError) {
    return (
      <View style={styles.centro}>
        <Text variant="bodyMedium" style={styles.mensaje}>
          No se pudo conectar con el servidor.
        </Text>
        <Button mode="contained" onPress={() => reservaQuery.refetch()}>
          Reintentar
        </Button>
      </View>
    );
  }

  if (!reserva) {
    return (
      <View style={styles.centro}>
        <Text variant="bodyMedium">Esta reserva no está disponible.</Text>
      </View>
    );
  }

  const puedeCancelar = reserva.estado === 'ACTIVA' || reserva.estado === 'CONFIRMADA';

  function iniciarCancelacion() {
    // Date.now() en un event handler es válido (no es render) — se calcula acá, en el momento
    // real en que el jugador pide cancelar, en vez de con un valor potencialmente stale.
    setSeríaTardia(new Date(reserva!.inicio).getTime() - Date.now() < DOS_HORAS_MS);
    setConfirmandoCancelacion(true);
  }

  async function confirmarCancelacion() {
    try {
      await cancelar.mutateAsync();
    } catch {
      // El error ya queda reflejado en cancelar.error, mostrado más abajo.
    } finally {
      setConfirmandoCancelacion(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text variant="headlineSmall">Reserva</Text>
      <Text variant="bodyMedium">
        {new Date(reserva.inicio).toLocaleString()} — {new Date(reserva.fin).toLocaleTimeString()}
      </Text>
      <Text variant="bodyMedium">Modalidad: {reserva.modalidad === 'INFORMAL' ? 'Informal' : 'Protegida'}</Text>
      <Text variant="bodyMedium" testID="reserva-estado">
        Estado: {reserva.estado}
      </Text>

      {puedeCancelar ? (
        <Button
          testID="reserva-crear-encuentro"
          mode="outlined"
          onPress={() => navigation.navigate('Encuentros', { screen: 'MatchCreate', params: { reservaId: reserva.id } } as never)}
          style={styles.boton}
        >
          Crear encuentro con esta reserva
        </Button>
      ) : null}

      {puedePagar ? (
        <PagoSeccion
          canchaId={reserva.canchaId}
          reservaId={reserva.id}
          minutosRestantes={minutosRestantes}
          control={control}
          handleSubmit={handleSubmit}
          errors={errors}
        />
      ) : null}

      {cancelar.isError ? (
        <Text variant="bodyMedium" style={styles.mensajeError}>
          {mensajeErrorCancelar(cancelar.error)}
        </Text>
      ) : null}

      {puedeCancelar ? (
        confirmandoCancelacion ? (
          <View style={styles.confirmacion} testID="reserva-confirmar-cancelacion">
            <Text variant="bodyMedium">
              {seríaTardia
                ? 'Faltan menos de 2 horas para el inicio: esta cancelación se marcará como tardía. ¿Confirmás?'
                : '¿Confirmás que querés cancelar esta reserva?'}
            </Text>
            <View style={styles.filaBotones}>
              <Button onPress={() => setConfirmandoCancelacion(false)}>Volver</Button>
              <Button
                testID="reserva-confirmar-cancelacion-boton"
                mode="contained"
                onPress={confirmarCancelacion}
                loading={cancelar.isPending}
                disabled={cancelar.isPending}
              >
                Confirmar cancelación
              </Button>
            </View>
          </View>
        ) : (
          <Button testID="reserva-cancelar" mode="outlined" onPress={iniciarCancelacion} style={styles.boton}>
            Cancelar reserva
          </Button>
        )
      ) : null}
    </ScrollView>
  );
}

interface PagoSeccionProps {
  canchaId: string;
  reservaId: string;
  minutosRestantes: number;
  control: ReturnType<typeof useForm<FormularioPago>>['control'];
  handleSubmit: ReturnType<typeof useForm<FormularioPago>>['handleSubmit'];
  errors: ReturnType<typeof useForm<FormularioPago>>['formState']['errors'];
}

function PagoSeccion({ canchaId, reservaId, minutosRestantes, control, handleSubmit, errors }: PagoSeccionProps) {
  const mediosPago = usePaymentMethods(canchaId);
  const declarar = useDeclarePaymentProof(reservaId);

  const onSubmit = handleSubmit(async (valores) => {
    try {
      await declarar.mutateAsync(valores);
    } catch {
      // El error ya queda reflejado en declarar.error, mostrado más abajo.
    }
  });

  return (
    <View style={styles.pago} testID="reserva-pago">
      <Text variant="titleMedium">Pago pendiente</Text>
      <Text variant="bodyMedium" testID="reserva-tiempo-restante">
        Tiempo restante: {minutosRestantes} min
      </Text>

      {mediosPago.data?.items.length ? (
        <View style={styles.campo}>
          <Text variant="bodySmall">Medios de pago del dueño:</Text>
          {mediosPago.data.items.map((medio) => (
            <Text key={medio.id} variant="bodyMedium">
              {medio.tipo}: {medio.dato} {medio.alias ? `(${medio.alias})` : ''}
            </Text>
          ))}
        </View>
      ) : null}

      <Controller
        control={control}
        name="medioPago"
        render={({ field }) => (
          <SegmentedButtons
            value={field.value}
            onValueChange={(valor) => field.onChange(valor as MedioDePago)}
            buttons={[
              { value: 'NEQUI', label: 'Nequi' },
              { value: 'TRANSFERENCIA', label: 'Transferencia' },
              { value: 'OTRO', label: 'Otro' },
            ]}
            style={styles.campo}
          />
        )}
      />

      <Controller
        control={control}
        name="referencia"
        rules={{ required: true }}
        render={({ field }) => (
          <View style={styles.campo}>
            <TextInput
              testID="reserva-pago-referencia"
              label="Referencia del pago"
              value={field.value}
              onChangeText={field.onChange}
              error={!!errors.referencia}
            />
            <HelperText type="error" visible={!!errors.referencia}>
              La referencia es obligatoria.
            </HelperText>
          </View>
        )}
      />

      {declarar.isError ? (
        <Text variant="bodyMedium" style={styles.mensajeError}>
          No se pudo declarar el pago. Revisá tu conexión e intentá de nuevo.
        </Text>
      ) : null}

      <Button
        testID="reserva-pago-declarar"
        mode="contained"
        onPress={onSubmit}
        loading={declarar.isPending}
        disabled={declarar.isPending}
      >
        Declarar pago
      </Button>
    </View>
  );
}

function mensajeErrorCancelar(error: unknown): string {
  if (error instanceof ApiError && error.status === 409) {
    return 'Esta reserva ya no se puede cancelar.';
  }
  return 'No se pudo cancelar la reserva. Revisá tu conexión e intentá de nuevo.';
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.lg,
    gap: spacing.xs,
  },
  centro: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  pago: {
    marginTop: spacing.md,
    marginBottom: spacing.md,
  },
  campo: {
    marginBottom: spacing.xs,
  },
  confirmacion: {
    marginTop: spacing.md,
  },
  filaBotones: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  mensajeError: {
    marginBottom: spacing.sm,
  },
  mensaje: {
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  boton: {
    marginTop: spacing.md,
  },
});
