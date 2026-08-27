import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SegmentedButtons, Text } from 'react-native-paper';

import type { CourtsStackParamList } from '../courts/CourtsStack';
import { CampoFecha } from '../shared/components/CampoFecha';
import { ApiError } from '../shared/api/httpClient';
import { AppButton } from '../shared/components/Button';
import { spacing } from '../shared/theme/theme';
import { useCourtOccupancy } from './hooks/useCourtOccupancy';
import { useCreateBooking } from './hooks/useCreateBooking';
import { useIdempotencyKey } from './hooks/useIdempotencyKey';
import type { Modalidad } from './api/types';

function aFechaIso(fecha: Date): string {
  return fecha.toISOString().split('T')[0];
}

function combinarFechaYHora(fecha: Date, hora: Date): Date {
  const combinado = new Date(fecha);
  combinado.setHours(hora.getHours(), hora.getMinutes(), 0, 0);
  return combinado;
}

function formatoHora(fecha: Date): string {
  return fecha.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

/** Creación de reserva (D2/D1 de design.md): franjas ocupadas de solo lectura, sin selector de
 * calendario/grilla — el 409 del backend sigue siendo el árbitro final bajo concurrencia. */
export function BookingCreateScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<CourtsStackParamList, 'BookingCreate'>>();
  const { params } = useRoute<RouteProp<CourtsStackParamList, 'BookingCreate'>>();
  const canchaId = params.canchaId;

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
  const [modalidad, setModalidad] = useState<Modalidad>('INFORMAL');

  const ocupacion = useCourtOccupancy(canchaId, aFechaIso(fecha));
  const { key: idempotencyKey, regenerate: regenerarClave } = useIdempotencyKey();
  const crear = useCreateBooking();

  useEffect(() => {
    regenerarClave();
    // Un cambio real de fecha/horario/modalidad es un intento nuevo (D1) — no incluir
    // `regenerarClave` en las deps: es estable pero su identidad no debe disparar esto.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fecha, horaInicio, horaFin, modalidad]);

  async function onSubmit() {
    const inicio = combinarFechaYHora(fecha, horaInicio);
    const fin = combinarFechaYHora(fecha, horaFin);
    try {
      const reserva = await crear.mutateAsync({
        datos: { canchaId, inicio: inicio.toISOString(), fin: fin.toISOString(), modalidad },
        idempotencyKey,
      });
      navigation.replace('BookingDetail', { reservaId: reserva.id });
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        ocupacion.refetch();
      }
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text variant="titleMedium">Fecha</Text>
      <CampoFecha
        testID="reserva-fecha"
        modo="date"
        valor={fecha}
        onCambiar={setFecha}
        etiquetaVacia="Seleccionar fecha"
        minimumDate={new Date()}
        style={styles.campo}
      />

      <Text variant="titleMedium">Franjas ocupadas ese día</Text>
      {ocupacion.isLoading ? (
        <Text variant="bodyMedium" style={styles.campo}>
          Cargando disponibilidad…
        </Text>
      ) : (ocupacion.data?.items.length ?? 0) === 0 ? (
        <Text variant="bodyMedium" style={styles.campo}>
          Sin franjas ocupadas todavía.
        </Text>
      ) : (
        <View style={styles.campo} testID="reserva-ocupadas">
          {ocupacion.data!.items.map((franja, indice) => (
            <Text key={indice} variant="bodyMedium">
              Ocupado: {formatoHora(new Date(franja.inicio))}–{formatoHora(new Date(franja.fin))}
            </Text>
          ))}
        </View>
      )}

      <Text variant="titleMedium">Horario</Text>
      <View style={styles.filaHoras}>
        <CampoFecha testID="reserva-hora-inicio" modo="time" valor={horaInicio} onCambiar={setHoraInicio} etiquetaVacia="Desde" prefijo="Desde" />
        <CampoFecha testID="reserva-hora-fin" modo="time" valor={horaFin} onCambiar={setHoraFin} etiquetaVacia="Hasta" prefijo="Hasta" />
      </View>

      <Text variant="titleMedium">Modalidad</Text>
      <SegmentedButtons
        value={modalidad}
        onValueChange={(valor) => setModalidad(valor as Modalidad)}
        buttons={[
          { value: 'INFORMAL', label: 'Informal' },
          { value: 'PROTEGIDA', label: 'Protegida' },
        ]}
        style={styles.campo}
      />
      <Text variant="bodySmall" style={styles.campo}>
        {modalidad === 'INFORMAL'
          ? 'Informal: no requiere pago por adelantado, pero podés perder el cupo si otro jugador reserva en modalidad Protegida sobre el mismo horario.'
          : 'Protegida: asegura tu cupo, pero debés subir un comprobante de pago dentro de una ventana de tiempo o la reserva se libera.'}
      </Text>

      {crear.isError ? (
        <Text variant="bodyMedium" style={styles.mensajeError}>
          {mensajeError(crear.error)}
        </Text>
      ) : null}

      <AppButton
        variant="primary"
        testID="reserva-guardar"
        onPress={onSubmit}
        loading={crear.isPending}
        disabled={crear.isPending}
        style={styles.boton}
      >
        Reservar
      </AppButton>
    </ScrollView>
  );
}

function mensajeError(error: unknown): string {
  if (error instanceof ApiError && error.status === 409) {
    return 'Ese horario ya no está disponible. Elegí otro.';
  }
  if (error instanceof ApiError && error.status === 400) {
    return 'La franja elegida no es válida.';
  }
  if (error instanceof ApiError && error.status === 404) {
    return 'Esta cancha ya no está disponible.';
  }
  return 'No se pudo crear la reserva. Revisá tu conexión e intentá de nuevo.';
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
