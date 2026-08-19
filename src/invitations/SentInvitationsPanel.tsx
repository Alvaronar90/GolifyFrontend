import { Controller, useForm } from 'react-hook-form';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { Button, HelperText, Text, TextInput } from 'react-native-paper';

import { spacing } from '../shared/theme/theme';
import { useCancelInvitation } from './hooks/useCancelInvitation';
import { useSendInvitation } from './hooks/useSendInvitation';
import { useSentInvitations } from './hooks/useSentInvitations';
import type { Invitation, TipoObjetivoInvitacion } from './api/types';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface FormValues {
  receptorId: string;
}

export interface SentInvitationsPanelTestIds {
  cargando: string;
  vacio: string;
  item: (id: string) => string;
  cancelar: (id: string) => string;
  receptorId: string;
  enviar: string;
}

interface SentInvitationsPanelProps {
  tipoObjetivo: TipoObjetivoInvitacion;
  objetivoId: string;
  tituloForm: string;
  textoVacio: string;
  mensajeError: (error: unknown) => string;
  testIds: SentInvitationsPanelTestIds;
}

/** Panel del organizador/capitán (D1 de design.md de add-tournaments-core): extraído de las
 * pantallas ya casi idénticas de matches y teams al aparecer un tercer caso (tournaments) — sin
 * búsqueda de jugadores por nombre, el backend no la expone, se ingresa el usuarioId directamente. */
export function SentInvitationsPanel({ tipoObjetivo, objetivoId, tituloForm, textoVacio, mensajeError, testIds }: SentInvitationsPanelProps) {
  const enviadas = useSentInvitations(tipoObjetivo, objetivoId);
  const enviar = useSendInvitation();
  const cancelar = useCancelInvitation(tipoObjetivo, objetivoId);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({ defaultValues: { receptorId: '' } });

  const onSubmit = handleSubmit(async (valores) => {
    try {
      await enviar.mutateAsync({ tipoObjetivo, objetivoId, receptorId: valores.receptorId });
      reset();
    } catch {
      // El error ya queda reflejado en enviar.error, mostrado más abajo.
    }
  });

  if (enviadas.isLoading) {
    return (
      <View style={styles.centro} testID={testIds.cargando}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (enviadas.isError) {
    return (
      <View style={styles.centro}>
        <Text variant="bodyMedium" style={styles.mensaje}>
          No se pudo conectar con el servidor.
        </Text>
        <Button mode="contained" onPress={() => enviadas.refetch()}>
          Reintentar
        </Button>
      </View>
    );
  }

  const items = enviadas.data?.items ?? [];

  return (
    <View style={styles.container}>
      <FlatList
        data={items}
        keyExtractor={(invitacion) => invitacion.id}
        ListEmptyComponent={
          <Text variant="bodyMedium" style={styles.mensaje} testID={testIds.vacio}>
            {textoVacio}
          </Text>
        }
        renderItem={({ item }: { item: Invitation }) => (
          <View style={styles.item} testID={testIds.item(item.id)}>
            <Text variant="bodyMedium">
              {item.receptorNombre ?? 'Jugador sin perfil completado'} — {item.estado}
            </Text>
            {item.estado === 'PENDIENTE' ? (
              <Button testID={testIds.cancelar(item.id)} onPress={() => cancelar.mutate(item.id)} loading={cancelar.isPending} disabled={cancelar.isPending}>
                Cancelar
              </Button>
            ) : null}
          </View>
        )}
      />

      <Text variant="titleMedium" style={styles.tituloForm}>
        {tituloForm}
      </Text>

      <Controller
        control={control}
        name="receptorId"
        rules={{ required: true, pattern: UUID_REGEX }}
        render={({ field }) => (
          <View style={styles.campo}>
            <TextInput
              testID={testIds.receptorId}
              label="ID del jugador a invitar"
              value={field.value}
              onChangeText={field.onChange}
              autoCapitalize="none"
              error={!!errors.receptorId}
            />
            <HelperText type="info" visible={!errors.receptorId}>
              El identificador único del jugador (no hay búsqueda por nombre todavía).
            </HelperText>
            <HelperText type="error" visible={!!errors.receptorId}>
              Ingresá un ID de jugador válido.
            </HelperText>
          </View>
        )}
      />

      {enviar.isError ? (
        <Text variant="bodyMedium" style={styles.mensajeError}>
          {mensajeError(enviar.error)}
        </Text>
      ) : null}

      <Button testID={testIds.enviar} mode="contained" onPress={onSubmit} loading={enviar.isPending} disabled={enviar.isPending}>
        Enviar invitación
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
  item: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
