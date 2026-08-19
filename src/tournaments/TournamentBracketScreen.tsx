import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { Button, Card, Text } from 'react-native-paper';

import { useSessionStore } from '../shared/session/sessionStore';
import { spacing } from '../shared/theme/theme';
import { useTournament } from './hooks/useTournament';
import { useTournamentMatches } from './hooks/useTournamentMatches';
import type { Match } from './api/types';
import type { TournamentsStackParamList } from './TournamentsStack';

/** Cuadro/calendario sin diagrama gráfico (D1 de design.md): secciones verticales por ronda para
 * eliminación simple, lista plana para todos contra todos — legible sin scroll horizontal. */
export function TournamentBracketScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<TournamentsStackParamList, 'TournamentBracket'>>();
  const { params } = useRoute<RouteProp<TournamentsStackParamList, 'TournamentBracket'>>();
  const usuarioId = useSessionStore((state) => state.sesion?.usuarioId);

  const torneoQuery = useTournament(params.tournamentId);
  const partidosQuery = useTournamentMatches(params.tournamentId);

  if (torneoQuery.isLoading || partidosQuery.isLoading) {
    return (
      <View style={styles.centro} testID="cuadro-cargando">
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (torneoQuery.isError || partidosQuery.isError) {
    return (
      <View style={styles.centro}>
        <Text variant="bodyMedium" style={styles.mensaje}>
          No se pudo conectar con el servidor.
        </Text>
        <Button
          mode="contained"
          onPress={() => {
            torneoQuery.refetch();
            partidosQuery.refetch();
          }}
        >
          Reintentar
        </Button>
      </View>
    );
  }

  if (!torneoQuery.data?.disponible || !torneoQuery.data.torneo) {
    return (
      <View style={styles.centro}>
        <Text variant="bodyMedium">Este torneo no está disponible.</Text>
      </View>
    );
  }

  const torneo = torneoQuery.data.torneo;
  const esOrganizador = torneo.organizadorId === usuarioId;
  const partidos = partidosQuery.data?.items ?? [];

  if (partidos.length === 0) {
    return (
      <View style={styles.centro} testID="cuadro-vacio">
        <Text variant="bodyMedium">Este torneo todavía no inició.</Text>
      </View>
    );
  }

  function puedeCargarResultado(partido: Match): boolean {
    return torneo.estado === 'EN_CURSO' && esOrganizador && partido.estado === 'PENDIENTE' && !!partido.equipoAId && !!partido.equipoBId;
  }

  function abrirPartido(partido: Match) {
    if (puedeCargarResultado(partido)) {
      navigation.navigate('MatchResult', { tournamentId: params.tournamentId, partidoId: partido.id });
    }
  }

  function tarjetaPartido(partido: Match) {
    const operable = puedeCargarResultado(partido);
    return (
      <Card key={partido.id} testID={`cuadro-partido-${partido.id}`} style={styles.tarjeta} onPress={operable ? () => abrirPartido(partido) : undefined}>
        <Card.Content>
          <Text variant="bodyMedium">{partido.equipoANombre ?? 'Por definir'}</Text>
          <Text variant="bodySmall">vs</Text>
          <Text variant="bodyMedium">{partido.equipoBNombre ?? 'Por definir'}</Text>
          {partido.estado !== 'PENDIENTE' ? (
            <Text variant="bodySmall" testID={`cuadro-partido-${partido.id}-marcador`}>
              {partido.estado === 'BYE' ? 'BYE' : `${partido.golesEquipoA} - ${partido.golesEquipoB}`}
              {partido.ganadorEquipoNombre ? ` (gana ${partido.ganadorEquipoNombre})` : ''}
            </Text>
          ) : operable ? (
            <Text variant="bodySmall" style={styles.aviso}>
              Tocá para cargar el resultado
            </Text>
          ) : null}
        </Card.Content>
      </Card>
    );
  }

  if (torneo.formato === 'TODOS_CONTRA_TODOS') {
    return (
      <ScrollView contentContainerStyle={styles.container} testID="cuadro-calendario">
        {partidos.map(tarjetaPartido)}
      </ScrollView>
    );
  }

  const rondas = new Map<number, Match[]>();
  for (const partido of partidos) {
    const lista = rondas.get(partido.ronda) ?? [];
    lista.push(partido);
    rondas.set(partido.ronda, lista);
  }

  return (
    <ScrollView contentContainerStyle={styles.container} testID="cuadro-eliminacion">
      {[...rondas.entries()]
        .sort(([a], [b]) => a - b)
        .map(([ronda, partidosDeRonda]) => (
          <View key={ronda} style={styles.ronda}>
            <Text variant="titleMedium">Ronda {ronda}</Text>
            {partidosDeRonda.map(tarjetaPartido)}
          </View>
        ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.lg,
  },
  centro: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  ronda: {
    marginBottom: spacing.md,
  },
  tarjeta: {
    marginTop: spacing.sm,
  },
  aviso: {
    marginTop: spacing.xs,
    fontStyle: 'italic',
  },
  mensaje: {
    marginBottom: spacing.md,
    textAlign: 'center',
  },
});
