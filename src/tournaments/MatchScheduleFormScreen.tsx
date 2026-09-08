import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { HelperText, Text } from 'react-native-paper';

import { useCourtsSearch } from '../courts/hooks/useCourtsSearch';
import type { Court } from '../courts/api/types';
import { UbicacionSelect, type UbicacionValue } from '../locations/components/UbicacionSelect';
import { ApiError } from '../shared/api/httpClient';
import { AppButton } from '../shared/components/Button';
import { AppCard } from '../shared/components/Card';
import { CampoFecha } from '../shared/components/CampoFecha';
import { EmptyState } from '../shared/components/EmptyState';
import { LoadingState } from '../shared/components/LoadingState';
import { spacing } from '../shared/theme/theme';
import { useScheduleMatch } from './hooks/useScheduleMatch';
import { useTournamentMatches } from './hooks/useTournamentMatches';
import type { TournamentsStackParamList } from './TournamentsStack';

function aplicarFecha(base: Date, nueva: Date): Date {
  const resultado = new Date(base);
  resultado.setFullYear(nueva.getFullYear(), nueva.getMonth(), nueva.getDate());
  return resultado;
}

function aplicarHora(base: Date, nueva: Date): Date {
  const resultado = new Date(base);
  resultado.setHours(nueva.getHours(), nueva.getMinutes(), 0, 0);
  return resultado;
}

function horaSiguiente(base: Date): Date {
  const resultado = new Date(base);
  resultado.setHours(resultado.getHours() + 1);
  return resultado;
}

/** Un rango a la vez (no reutiliza el picker de fecha+hora combinado porque no existe uno en el
 * repo): dos `CampoFecha` por borde (fecha y hora), mismo patrón de combinar-sobre-el-mismo-Date ya
 * usado implícitamente por `TournamentFormScreen` para `fechaInicio`. La lista de canchas reutiliza
 * `useCourtsSearch`/`UbicacionSelect` de `courts`, sin buscador nuevo. */
export function MatchScheduleFormScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<TournamentsStackParamList, 'MatchSchedule'>>();
  const { params } = useRoute<RouteProp<TournamentsStackParamList, 'MatchSchedule'>>();

  const partidosQuery = useTournamentMatches(params.tournamentId);
  const asignar = useScheduleMatch(params.tournamentId);

  const [ubicacion, setUbicacion] = useState<UbicacionValue>({ departamentoId: null, municipioId: null });
  const [canchaId, setCanchaId] = useState<string | null>(null);
  const [inicio, setInicio] = useState<Date>(() => horaSiguiente(new Date()));
  const [fin, setFin] = useState<Date>(() => horaSiguiente(horaSiguiente(new Date())));
  const [yaPrecargado, setYaPrecargado] = useState(false);

  const canchasQuery = useCourtsSearch(ubicacion.municipioId);
  const canchas = canchasQuery.data?.pages.flatMap((pagina) => pagina.items) ?? [];

  const partido = (partidosQuery.data?.items ?? []).find((item) => item.id === params.partidoId);

  useEffect(() => {
    if (partido?.canchaId && partido.inicio && partido.fin && !yaPrecargado) {
      setCanchaId(partido.canchaId);
      setInicio(new Date(partido.inicio));
      setFin(new Date(partido.fin));
      setYaPrecargado(true);
    }
  }, [partido, yaPrecargado]);

  if (partidosQuery.isLoading) {
    return <LoadingState testID="horario-cargando" />;
  }

  if (!partido) {
    return <EmptyState message="Este partido no está disponible." />;
  }

  function onSubmit() {
    if (!canchaId) {
      return;
    }
    asignar.mutate(
      { partidoId: params.partidoId, datos: { canchaId: canchaId as string, inicio: inicio.toISOString(), fin: fin.toISOString() } },
      { onSuccess: () => navigation.goBack() },
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text variant="headlineSmall" style={styles.titulo}>
        {partido.equipoANombre ?? 'Equipo A'} vs {partido.equipoBNombre ?? 'Equipo B'}
      </Text>

      <Text variant="titleMedium">Cancha</Text>
      <UbicacionSelect value={ubicacion} onChange={setUbicacion} />
      {ubicacion.municipioId == null ? (
        <Text variant="bodySmall" style={styles.aviso}>
          Seleccioná un departamento y un municipio para ver canchas disponibles.
        </Text>
      ) : canchas.length === 0 && !canchasQuery.isLoading ? (
        <Text variant="bodySmall" style={styles.aviso}>
          No hay canchas activas en ese municipio.
        </Text>
      ) : (
        canchas.map((cancha: Court) => (
          <AppCard
            key={cancha.id}
            testID={`horario-cancha-${cancha.id}`}
            style={[styles.tarjetaCancha, canchaId === cancha.id ? styles.tarjetaCanchaSeleccionada : null]}
            onPress={() => setCanchaId(cancha.id)}
          >
            <AppCard.Title title={cancha.nombre} subtitle={cancha.direccion} />
          </AppCard>
        ))
      )}
      {!canchaId ? (
        <HelperText type="error" visible testID="horario-cancha-error">
          Elegí una cancha antes de guardar.
        </HelperText>
      ) : null}

      <Text variant="titleMedium">Desde</Text>
      <View style={styles.filaFecha}>
        <CampoFecha
          testID="horario-inicio-fecha"
          modo="date"
          valor={inicio}
          onCambiar={(fecha) => setInicio((actual) => aplicarFecha(actual, fecha))}
          etiquetaVacia="Fecha"
          minimumDate={new Date()}
          style={styles.campoFecha}
        />
        <CampoFecha
          testID="horario-inicio-hora"
          modo="time"
          valor={inicio}
          onCambiar={(hora) => setInicio((actual) => aplicarHora(actual, hora))}
          etiquetaVacia="Hora"
          style={styles.campoFecha}
        />
      </View>

      <Text variant="titleMedium">Hasta</Text>
      <View style={styles.filaFecha}>
        <CampoFecha
          testID="horario-fin-fecha"
          modo="date"
          valor={fin}
          onCambiar={(fecha) => setFin((actual) => aplicarFecha(actual, fecha))}
          etiquetaVacia="Fecha"
          minimumDate={new Date()}
          style={styles.campoFecha}
        />
        <CampoFecha
          testID="horario-fin-hora"
          modo="time"
          valor={fin}
          onCambiar={(hora) => setFin((actual) => aplicarHora(actual, hora))}
          etiquetaVacia="Hora"
          style={styles.campoFecha}
        />
      </View>
      {inicio >= fin ? (
        <HelperText type="error" visible testID="horario-rango-error">
          La hora de inicio debe ser anterior a la de fin.
        </HelperText>
      ) : null}

      {asignar.isError ? (
        <Text variant="bodyMedium" style={styles.mensajeError}>
          {mensajeError(asignar.error)}
        </Text>
      ) : null}

      <AppButton
        variant="primary"
        testID="horario-guardar"
        onPress={onSubmit}
        loading={asignar.isPending}
        disabled={asignar.isPending || !canchaId || inicio >= fin}
        style={styles.boton}
      >
        Guardar
      </AppButton>
    </ScrollView>
  );
}

function mensajeError(error: unknown): string {
  if (error instanceof ApiError && error.status === 400) {
    return 'La cancha elegida no está disponible, o el horario es inválido.';
  }
  if (error instanceof ApiError && error.status === 409) {
    return 'Ese horario se superpone con otro partido en la misma cancha, o el partido ya no admite cambios.';
  }
  return 'No se pudo guardar el horario. Revisá tu conexión e intentá de nuevo.';
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.lg,
    gap: spacing.sm,
  },
  titulo: {
    marginBottom: spacing.md,
  },
  tarjetaCancha: {
    marginBottom: spacing.xs,
  },
  tarjetaCanchaSeleccionada: {
    borderWidth: 2,
  },
  aviso: {
    marginBottom: spacing.sm,
    fontStyle: 'italic',
  },
  filaFecha: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  campoFecha: {
    flex: 1,
  },
  mensajeError: {
    marginBottom: spacing.sm,
  },
  boton: {
    marginTop: spacing.sm,
  },
});
