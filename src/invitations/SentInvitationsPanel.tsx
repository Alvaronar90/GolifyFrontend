import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { FlatList, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';

import type { JugadorResumen } from '../players/api/playersApi';
import { BuscadorJugadores } from '../players/components/BuscadorJugadores';
import { AppButton } from '../shared/components/Button';
import { AppTextField } from '../shared/components/Input';
import { ApiError } from '../shared/api/httpClient';
import { ErrorState } from '../shared/components/ErrorState';
import { LoadingState } from '../shared/components/LoadingState';
import { spacing } from '../shared/theme/theme';
import { useCancelInvitation } from './hooks/useCancelInvitation';
import { useSendInvitation } from './hooks/useSendInvitation';
import { useSendTeamInvitation } from './hooks/useSendTeamInvitation';
import { useSentInvitations } from './hooks/useSentInvitations';
import type { Invitation, TeamInvitationBatchResponse, TipoObjetivoInvitacion } from './api/types';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ETIQUETA_MOTIVO_OMISION: Record<string, string> = {
  YA_PARTICIPA: 'ya participa en el encuentro',
  INVITACION_PENDIENTE_EXISTENTE: 'ya tiene una invitación pendiente',
  USUARIO_INACTIVO: 'tiene la cuenta inactiva',
};

function mensajeErrorEquipo(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 404) {
      return 'Ese equipo no existe.';
    }
    if (error.status === 409 && error.message === 'El equipo no está activo') {
      return 'Ese equipo ya no está activo (disuelto).';
    }
    if (error.status === 409 && error.message === 'Ningún miembro del equipo es elegible para esta invitación') {
      return 'Ningún miembro de ese equipo puede ser invitado (ya participan, tienen invitación pendiente o su cuenta está inactiva).';
    }
    if (error.status === 409) {
      return 'El encuentro ya no está vigente para enviar invitaciones.';
    }
  }
  return 'No se pudo enviar la invitación al equipo. Revisá tu conexión e intentá de nuevo.';
}

interface FormValuesEquipo {
  equipoId: string;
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
  /** Habilita, además del envío individual, una sección para invitar a un equipo completo
   * (design.md Decision #4 de encuentros-configuracion-avanzada) — solo la usa `matches`. */
  permiteEquipo?: boolean;
}

/** Panel del organizador/capitán (D1 de design.md de add-tournaments-core): extraído de las
 * pantallas ya casi idénticas de matches y teams al aparecer un tercer caso (tournaments). Los
 * jugadores se eligen con el buscador por nombre (encuentro-creacion-completa), ya no por id. */
export function SentInvitationsPanel({
  tipoObjetivo,
  objetivoId,
  tituloForm,
  textoVacio,
  mensajeError,
  testIds,
  permiteEquipo,
}: SentInvitationsPanelProps) {
  const enviadas = useSentInvitations(tipoObjetivo, objetivoId);
  const enviar = useSendInvitation();
  const enviarAEquipo = useSendTeamInvitation(objetivoId);
  const cancelar = useCancelInvitation(tipoObjetivo, objetivoId);
  const [resultadoLote, setResultadoLote] = useState<TeamInvitationBatchResponse | null>(null);
  const [seleccionados, setSeleccionados] = useState<JugadorResumen[]>([]);
  const [errorEnvio, setErrorEnvio] = useState<unknown>(null);

  const {
    control: controlEquipo,
    handleSubmit: handleSubmitEquipo,
    reset: resetEquipo,
    formState: { errors: erroresEquipo },
  } = useForm<FormValuesEquipo>({ defaultValues: { equipoId: '' } });

  // Una invitación por jugador elegido, en orden; los que fallan quedan elegidos para reintentar y
  // se muestra el motivo del primer error.
  async function onSubmit() {
    setErrorEnvio(null);
    const pendientes: JugadorResumen[] = [];
    let primerError: unknown = null;
    for (const jugador of seleccionados) {
      try {
        await enviar.mutateAsync({ tipoObjetivo, objetivoId, receptorId: jugador.usuarioId });
      } catch (error) {
        pendientes.push(jugador);
        primerError = primerError ?? error;
      }
    }
    setSeleccionados(pendientes);
    setErrorEnvio(primerError);
  }

  const onSubmitEquipo = handleSubmitEquipo(async (valores) => {
    try {
      setResultadoLote(null);
      const resultado = await enviarAEquipo.mutateAsync(valores.equipoId);
      setResultadoLote(resultado);
      resetEquipo();
    } catch {
      // El error ya queda reflejado en enviarAEquipo.error, mostrado más abajo.
    }
  });

  if (enviadas.isLoading) {
    return <LoadingState testID={testIds.cargando} />;
  }

  if (enviadas.isError) {
    return <ErrorState onRetry={() => enviadas.refetch()} />;
  }

  const items = enviadas.data?.items ?? [];
  const yaInvitados = items.filter((i) => i.estado === 'PENDIENTE' || i.estado === 'ACEPTADA').map((i) => i.receptorId);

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
              <AppButton
                variant="danger"
                testID={testIds.cancelar(item.id)}
                onPress={() => cancelar.mutate(item.id)}
                loading={cancelar.isPending}
                disabled={cancelar.isPending}
              >
                Cancelar
              </AppButton>
            ) : null}
          </View>
        )}
      />

      <Text variant="titleMedium" style={styles.tituloForm}>
        {tituloForm}
      </Text>

      <BuscadorJugadores
        testID={testIds.receptorId}
        seleccionados={seleccionados}
        onCambiar={setSeleccionados}
        excluidos={yaInvitados}
      />

      {errorEnvio ? (
        <Text variant="bodyMedium" style={styles.mensajeError}>
          {mensajeError(errorEnvio)}
        </Text>
      ) : null}

      <AppButton
        variant="primary"
        testID={testIds.enviar}
        onPress={onSubmit}
        loading={enviar.isPending}
        disabled={enviar.isPending || seleccionados.length === 0}
      >
        {seleccionados.length > 1 ? `Enviar ${seleccionados.length} invitaciones` : 'Enviar invitación'}
      </AppButton>

      {permiteEquipo ? (
        <View style={styles.seccionEquipo}>
          <Text variant="titleMedium" style={styles.tituloForm}>
            O invitar a un equipo completo
          </Text>

          <Controller
            control={controlEquipo}
            name="equipoId"
            rules={{ required: true, pattern: UUID_REGEX }}
            render={({ field }) => (
              <AppTextField
                testID="convocar-equipo-id"
                label="ID del equipo a convocar"
                value={field.value}
                onChangeText={field.onChange}
                autoCapitalize="none"
                error={!!erroresEquipo.equipoId}
                helperText={
                  erroresEquipo.equipoId
                    ? 'Ingresá un ID de equipo válido.'
                    : 'Se invita a todos los miembros elegibles del equipo.'
                }
              />
            )}
          />

          {enviarAEquipo.isError ? (
            <Text variant="bodyMedium" style={styles.mensajeError} testID="convocar-equipo-error">
              {mensajeErrorEquipo(enviarAEquipo.error)}
            </Text>
          ) : null}

          {resultadoLote ? (
            <View testID="convocar-equipo-resultado">
              <Text variant="bodyMedium">{`Se enviaron ${resultadoLote.invitacionesCreadas.length} invitación(es).`}</Text>
              {resultadoLote.miembrosOmitidos.length > 0 ? (
                <View>
                  <Text variant="bodySmall">Miembros omitidos:</Text>
                  {resultadoLote.miembrosOmitidos.map((omitido) => (
                    <Text variant="bodySmall" key={omitido.usuarioId}>
                      {`${omitido.usuarioId}: ${ETIQUETA_MOTIVO_OMISION[omitido.motivo] ?? omitido.motivo}`}
                    </Text>
                  ))}
                </View>
              ) : null}
            </View>
          ) : null}

          <AppButton
            variant="outline"
            testID="convocar-equipo-enviar"
            onPress={onSubmitEquipo}
            loading={enviarAEquipo.isPending}
            disabled={enviarAEquipo.isPending}
          >
            Enviar a equipo
          </AppButton>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
  seccionEquipo: {
    marginTop: spacing.md,
  },
  mensajeError: {
    marginBottom: spacing.sm,
  },
  mensaje: {
    marginBottom: spacing.md,
    textAlign: 'center',
  },
});
