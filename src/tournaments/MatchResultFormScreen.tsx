import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { Button, HelperText, SegmentedButtons, Text, TextInput } from 'react-native-paper';

import { ApiError } from '../shared/api/httpClient';
import { spacing } from '../shared/theme/theme';
import { useRegisterMatchResult } from './hooks/useRegisterMatchResult';
import { useTournament } from './hooks/useTournament';
import { useTournamentMatches } from './hooks/useTournamentMatches';
import type { TournamentsStackParamList } from './TournamentsStack';

/** Un solo formulario para ambos formatos (D3 de design.md): el empate solo exige elegir ganador
 * cuando el torneo dueño del partido es ELIMINACION_SIMPLE. */
export function MatchResultFormScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<TournamentsStackParamList, 'MatchResult'>>();
  const { params } = useRoute<RouteProp<TournamentsStackParamList, 'MatchResult'>>();

  const torneoQuery = useTournament(params.tournamentId);
  const partidosQuery = useTournamentMatches(params.tournamentId);
  const registrar = useRegisterMatchResult(params.tournamentId);

  const [golesA, setGolesA] = useState('');
  const [golesB, setGolesB] = useState('');
  const [ganadorEquipoId, setGanadorEquipoId] = useState('');
  const [faltaGanador, setFaltaGanador] = useState(false);

  if (torneoQuery.isLoading || partidosQuery.isLoading) {
    return (
      <View style={styles.centro} testID="resultado-cargando">
        <ActivityIndicator size="large" />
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
  const partido = (partidosQuery.data?.items ?? []).find((item) => item.id === params.partidoId);

  if (!partido) {
    return (
      <View style={styles.centro}>
        <Text variant="bodyMedium">Este partido no está disponible.</Text>
      </View>
    );
  }

  const numA = Number(golesA);
  const numB = Number(golesB);
  const golesValidos = golesA !== '' && golesB !== '' && Number.isInteger(numA) && Number.isInteger(numB) && numA >= 0 && numB >= 0;
  const esEmpate = golesValidos && numA === numB;
  const exigeGanador = torneo.formato === 'ELIMINACION_SIMPLE' && esEmpate;

  function onSubmit() {
    if (!golesValidos) {
      return;
    }
    if (exigeGanador && !ganadorEquipoId) {
      setFaltaGanador(true);
      return;
    }
    setFaltaGanador(false);
    registrar.mutate(
      {
        partidoId: params.partidoId,
        datos: {
          golesEquipoA: numA,
          golesEquipoB: numB,
          ...(exigeGanador ? { ganadorEquipoId } : {}),
        },
      },
      { onSuccess: () => navigation.goBack() },
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text variant="headlineSmall" style={styles.titulo}>
        {partido.equipoANombre ?? 'Equipo A'} vs {partido.equipoBNombre ?? 'Equipo B'}
      </Text>

      <TextInput testID="resultado-goles-a" label={`Goles ${partido.equipoANombre ?? 'equipo A'}`} value={golesA} onChangeText={setGolesA} keyboardType="number-pad" style={styles.campo} />
      <TextInput testID="resultado-goles-b" label={`Goles ${partido.equipoBNombre ?? 'equipo B'}`} value={golesB} onChangeText={setGolesB} keyboardType="number-pad" style={styles.campo} />

      {exigeGanador ? (
        <View style={styles.campo}>
          <Text variant="titleMedium">Empate — elegí el equipo ganador</Text>
          <SegmentedButtons
            value={ganadorEquipoId}
            onValueChange={(valor) => {
              setGanadorEquipoId(valor);
              setFaltaGanador(false);
            }}
            buttons={[
              { value: partido.equipoAId ?? '', label: partido.equipoANombre ?? 'Equipo A' },
              { value: partido.equipoBId ?? '', label: partido.equipoBNombre ?? 'Equipo B' },
            ]}
          />
          <HelperText type="error" visible={faltaGanador}>
            Elegí un equipo ganador antes de continuar.
          </HelperText>
        </View>
      ) : null}

      {registrar.isError ? (
        <Text variant="bodyMedium" style={styles.mensajeError}>
          {mensajeError(registrar.error)}
        </Text>
      ) : null}

      <Button testID="resultado-guardar" mode="contained" onPress={onSubmit} loading={registrar.isPending} disabled={registrar.isPending} style={styles.boton}>
        Guardar
      </Button>
    </ScrollView>
  );
}

function mensajeError(error: unknown): string {
  if (error instanceof ApiError && error.status === 409) {
    return 'Este partido ya no se puede cargar (ya tiene resultado, o un equipo todavía no está definido).';
  }
  if (error instanceof ApiError && error.status === 400) {
    return 'Falta elegir el equipo ganador para este empate.';
  }
  return 'No se pudo guardar el resultado. Revisá tu conexión e intentá de nuevo.';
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
