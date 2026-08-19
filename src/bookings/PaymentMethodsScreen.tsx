import { RouteProp, useRoute } from '@react-navigation/native';
import { Controller, useForm } from 'react-hook-form';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { Button, Card, HelperText, SegmentedButtons, Text, TextInput } from 'react-native-paper';

import type { CourtsStackParamList } from '../courts/CourtsStack';
import { spacing } from '../shared/theme/theme';
import { useDeletePaymentMethod } from './hooks/useDeletePaymentMethod';
import { usePaymentMethods } from './hooks/usePaymentMethods';
import { usePublishPaymentMethod } from './hooks/usePublishPaymentMethod';
import type { PaymentMethod, TipoMedioPago } from './api/types';

interface FormValues {
  tipo: TipoMedioPago;
  dato: string;
  alias: string;
}

/** Gestión de medios de pago por cancha propia (D4 de design.md) — pantalla operativa separada de
 * CourtFormScreen (edición de los datos estáticos de la cancha). */
export function PaymentMethodsScreen() {
  const { params } = useRoute<RouteProp<CourtsStackParamList, 'PaymentMethods'>>();
  const medios = usePaymentMethods(params.canchaId);
  const publicar = usePublishPaymentMethod(params.canchaId);
  const eliminar = useDeletePaymentMethod(params.canchaId);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({ defaultValues: { tipo: 'NEQUI', dato: '', alias: '' } });

  if (medios.isLoading) {
    return (
      <View style={styles.centro} testID="medios-cargando">
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (medios.isError) {
    return (
      <View style={styles.centro}>
        <Text variant="bodyMedium" style={styles.mensaje}>
          No se pudo conectar con el servidor.
        </Text>
        <Button mode="contained" onPress={() => medios.refetch()}>
          Reintentar
        </Button>
      </View>
    );
  }

  const onSubmit = handleSubmit(async (valores) => {
    try {
      await publicar.mutateAsync({ tipo: valores.tipo, dato: valores.dato, alias: valores.alias || undefined });
      reset();
    } catch {
      // El error ya queda reflejado en publicar.error, mostrado más abajo.
    }
  });

  return (
    <View style={styles.container}>
      <FlatList
        data={medios.data?.items ?? []}
        keyExtractor={(medio) => medio.id}
        ListEmptyComponent={
          <Text variant="bodyMedium" style={styles.mensaje} testID="medios-vacio">
            Todavía no publicaste ningún medio de pago.
          </Text>
        }
        renderItem={({ item }: { item: PaymentMethod }) => (
          <Card testID={`medio-${item.id}`} style={styles.tarjeta}>
            <Card.Title title={`${item.tipo}: ${item.dato}`} subtitle={item.alias ?? undefined} />
            <Card.Actions>
              <Button
                testID={`medio-eliminar-${item.id}`}
                onPress={() => eliminar.mutate(item.id)}
                loading={eliminar.isPending}
                disabled={eliminar.isPending}
              >
                Eliminar
              </Button>
            </Card.Actions>
          </Card>
        )}
      />

      <Text variant="titleMedium" style={styles.tituloForm}>
        Publicar medio de pago
      </Text>

      <Controller
        control={control}
        name="tipo"
        render={({ field }) => (
          <SegmentedButtons
            value={field.value}
            onValueChange={(valor) => field.onChange(valor as TipoMedioPago)}
            buttons={[
              { value: 'NEQUI', label: 'Nequi' },
              { value: 'CUENTA_BANCARIA', label: 'Cuenta' },
              { value: 'OTRO', label: 'Otro' },
            ]}
            style={styles.campo}
          />
        )}
      />

      <Controller
        control={control}
        name="dato"
        rules={{ required: true }}
        render={({ field }) => (
          <View style={styles.campo}>
            <TextInput
              testID="medio-dato"
              label="Número o dato"
              value={field.value}
              onChangeText={field.onChange}
              error={!!errors.dato}
            />
            <HelperText type="error" visible={!!errors.dato}>
              Este campo es obligatorio.
            </HelperText>
          </View>
        )}
      />

      <Controller
        control={control}
        name="alias"
        render={({ field }) => (
          <View style={styles.campo}>
            <TextInput testID="medio-alias" label="Alias (opcional)" value={field.value} onChangeText={field.onChange} />
          </View>
        )}
      />

      {publicar.isError ? (
        <Text variant="bodyMedium" style={styles.mensajeError}>
          No se pudo publicar el medio de pago. Revisá tu conexión e intentá de nuevo.
        </Text>
      ) : null}

      <Button testID="medio-publicar" mode="contained" onPress={onSubmit} loading={publicar.isPending} disabled={publicar.isPending}>
        Publicar
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: spacing.lg,
  },
  centro: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  tarjeta: {
    marginBottom: spacing.sm,
  },
  tituloForm: {
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  campo: {
    marginBottom: spacing.xs,
  },
  mensajeError: {
    marginBottom: spacing.sm,
  },
  mensaje: {
    marginBottom: spacing.md,
    textAlign: 'center',
  },
});
