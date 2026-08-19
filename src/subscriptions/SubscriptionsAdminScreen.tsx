import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Button, Text, TextInput } from 'react-native-paper';

import { ApiError } from '../shared/api/httpClient';
import { spacing } from '../shared/theme/theme';
import { useActivatePremium } from './hooks/useActivatePremium';
import { useRevokePremium } from './hooks/useRevokePremium';
import { useSubscriptionByUserId } from './hooks/useSubscriptionByUserId';

/** Panel de administración (D2 de design.md): un solo campo de búsqueda por usuarioId — sin
 * búsqueda de jugadores por nombre, mismo motivo que la convocatoria de invitations. */
export function SubscriptionsAdminScreen() {
  const [usuarioIdInput, setUsuarioIdInput] = useState('');
  const [usuarioIdBuscado, setUsuarioIdBuscado] = useState('');

  const suscripcion = useSubscriptionByUserId(usuarioIdBuscado);
  const activar = useActivatePremium(usuarioIdBuscado);
  const revocar = useRevokePremium(usuarioIdBuscado);

  return (
    <View style={styles.container}>
      <Text variant="headlineSmall">Administrar suscripciones</Text>

      <TextInput
        testID="admin-usuario-id"
        label="ID del usuario"
        value={usuarioIdInput}
        onChangeText={setUsuarioIdInput}
        autoCapitalize="none"
        style={styles.campo}
      />
      <Button testID="admin-buscar" mode="contained" onPress={() => setUsuarioIdBuscado(usuarioIdInput)} style={styles.campo}>
        Buscar
      </Button>

      {usuarioIdBuscado ? (
        suscripcion.isLoading ? (
          <View style={styles.centro} testID="admin-cargando">
            <ActivityIndicator size="large" />
          </View>
        ) : suscripcion.isError ? (
          <Text variant="bodyMedium" style={styles.mensajeError}>
            {mensajeErrorBusqueda(suscripcion.error)}
          </Text>
        ) : (
          <View style={styles.resultado} testID="admin-resultado">
            <Text variant="bodyMedium">{suscripcion.data!.tienePremium ? 'Tiene Premium activo.' : 'No tiene Premium.'}</Text>

            {activar.isError ? (
              <Text variant="bodyMedium" style={styles.mensajeError}>
                {mensajeErrorActivar(activar.error)}
              </Text>
            ) : null}
            {revocar.isError ? (
              <Text variant="bodyMedium" style={styles.mensajeError}>
                {mensajeErrorRevocar(revocar.error)}
              </Text>
            ) : null}

            {suscripcion.data!.tienePremium ? (
              <Button testID="admin-revocar" mode="outlined" onPress={() => revocar.mutate()} loading={revocar.isPending} disabled={revocar.isPending}>
                Revocar Premium
              </Button>
            ) : (
              <Button testID="admin-activar" mode="contained" onPress={() => activar.mutate()} loading={activar.isPending} disabled={activar.isPending}>
                Activar Premium
              </Button>
            )}
          </View>
        )
      ) : null}
    </View>
  );
}

function mensajeErrorBusqueda(error: unknown): string {
  if (error instanceof ApiError && error.status === 404) {
    return 'No se encontró ese usuario.';
  }
  return 'No se pudo conectar con el servidor.';
}

function mensajeErrorActivar(error: unknown): string {
  if (error instanceof ApiError && error.status === 409) {
    return 'No se puede activar Premium para este usuario (rol no elegible o inactivo).';
  }
  return 'No se pudo activar Premium. Revisá tu conexión e intentá de nuevo.';
}

function mensajeErrorRevocar(error: unknown): string {
  if (error instanceof ApiError && error.status === 409) {
    return 'Este usuario no tiene una suscripción activa para revocar.';
  }
  return 'No se pudo revocar Premium. Revisá tu conexión e intentá de nuevo.';
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: spacing.lg,
  },
  centro: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  campo: {
    marginBottom: spacing.sm,
  },
  resultado: {
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  mensajeError: {
    marginBottom: spacing.sm,
  },
});
