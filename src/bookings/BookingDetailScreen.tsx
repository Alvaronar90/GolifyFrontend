import { NavigationProp, ParamListBase, RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { ScrollView, StyleSheet, View } from 'react-native';
import { HelperText, SegmentedButtons, Text } from 'react-native-paper';

import type { CourtsStackParamList } from '../courts/CourtsStack';
import { ApiError } from '../shared/api/httpClient';
import { AppButton } from '../shared/components/Button';
import { AppTextField } from '../shared/components/Input';
import { EmptyState } from '../shared/components/EmptyState';
import { ErrorState } from '../shared/components/ErrorState';
import { LoadingState } from '../shared/components/LoadingState';
import { useSessionStore } from '../shared/session/sessionStore';
import { spacing } from '../shared/theme/theme';
import { useBooking } from './hooks/useBooking';
import { useCancelBooking } from './hooks/useCancelBooking';
import { useFormalizeBooking } from './hooks/useFormalizeBooking';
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
  const formalizar = useFormalizeBooking(params.reservaId);
  const usuarioId = useSessionStore((state) => state.sesion?.usuarioId);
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
    return <LoadingState testID="reserva-cargando" />;
  }

  if (reservaQuery.isError) {
    return <ErrorState onRetry={() => reservaQuery.refetch()} />;
  }

  if (!reserva) {
    return <EmptyState message="Esta reserva no está disponible." />;
  }

  const puedeCancelar = reserva.estado === 'ACTIVA' || reserva.estado === 'CONFIRMADA';
  // encuentro-creacion-completa: una reserva INFORMAL (ej. la que crea un encuentro con cancha) se
  // paga pasándola a PROTEGIDA; desde ahí aplica el flujo de comprobante de siempre.
  const puedeFormalizar =
    reserva.modalidad === 'INFORMAL' && reserva.estado === 'ACTIVA' && reserva.titularId === usuarioId;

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
        <AppButton
          variant="outline"
          testID="reserva-crear-encuentro"
          onPress={() =>
            navigation.navigate('Encuentros', { screen: 'MatchCreate', params: { reservaId: reserva.id } } as never)
          }
          style={styles.boton}
        >
          Crear encuentro con esta reserva
        </AppButton>
      ) : null}

      {puedeFormalizar ? (
        <View style={styles.formalizar} testID="reserva-formalizar-seccion">
          <HelperText type="info" visible>
            Esta reserva es informal: otra reserva protegida puede desplazarla. Hacé el pago formal para asegurar la
            cancha.
          </HelperText>
          {formalizar.isError ? (
            <Text variant="bodyMedium" style={styles.mensajeError}>
              {formalizar.error instanceof ApiError && formalizar.error.status === 409
                ? 'Esta reserva ya no se puede formalizar.'
                : 'No se pudo iniciar el pago. Revisá tu conexión e intentá de nuevo.'}
            </Text>
          ) : null}
          <AppButton
            variant="primary"
            icon="cash-check"
            testID="reserva-formalizar"
            onPress={() => formalizar.mutate()}
            loading={formalizar.isPending}
            disabled={formalizar.isPending}
          >
            Hacer pago formal
          </AppButton>
        </View>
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
              <AppButton variant="ghost" onPress={() => setConfirmandoCancelacion(false)}>
                Volver
              </AppButton>
              <AppButton
                variant="danger"
                testID="reserva-confirmar-cancelacion-boton"
                onPress={confirmarCancelacion}
                loading={cancelar.isPending}
                disabled={cancelar.isPending}
              >
                Confirmar cancelación
              </AppButton>
            </View>
          </View>
        ) : (
          <AppButton variant="outline" testID="reserva-cancelar" onPress={iniciarCancelacion} style={styles.boton}>
            Cancelar reserva
          </AppButton>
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
          <AppTextField
            testID="reserva-pago-referencia"
            label="Referencia del pago"
            value={field.value}
            onChangeText={field.onChange}
            error={!!errors.referencia}
            helperText={errors.referencia ? 'La referencia es obligatoria.' : undefined}
          />
        )}
      />

      {declarar.isError ? (
        <Text variant="bodyMedium" style={styles.mensajeError}>
          No se pudo declarar el pago. Revisá tu conexión e intentá de nuevo.
        </Text>
      ) : null}

      <AppButton
        variant="primary"
        testID="reserva-pago-declarar"
        onPress={onSubmit}
        loading={declarar.isPending}
        disabled={declarar.isPending}
      >
        Declarar pago
      </AppButton>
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
  formalizar: {
    marginTop: spacing.md,
  },
  boton: {
    marginTop: spacing.md,
  },
});
