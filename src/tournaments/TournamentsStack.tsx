import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { useAppHeaderOptions } from '../shared/navigation/headerOptions';
import { MatchResultFormScreen } from './MatchResultFormScreen';
import { MatchScheduleFormScreen } from './MatchScheduleFormScreen';
import { MyTournamentsScreen } from './MyTournamentsScreen';
import { TournamentBracketScreen } from './TournamentBracketScreen';
import { TournamentDetailScreen } from './TournamentDetailScreen';
import { TournamentFormScreen } from './TournamentFormScreen';
import { TournamentInvitationsScreen } from './TournamentInvitationsScreen';
import { TournamentStandingsScreen } from './TournamentStandingsScreen';
import { TournamentsSearchScreen } from './TournamentsSearchScreen';

export type TournamentsStackParamList = {
  TournamentsHome: undefined;
  TournamentDetail: { tournamentId: string };
  TournamentForm: { tournamentId?: string };
  MyTournaments: undefined;
  TournamentInvitations: { tournamentId: string };
  TournamentBracket: { tournamentId: string };
  MatchResult: { tournamentId: string; partidoId: string };
  MatchSchedule: { tournamentId: string; partidoId: string };
  TournamentStandings: { tournamentId: string };
};

const Stack = createNativeStackNavigator<TournamentsStackParamList>();

/** Stack anidado dentro de la tab "Torneos" — mismo patrón que CourtsStack/MatchesStack/TeamsStack. */
export function TournamentsStack() {
  const headerOptions = useAppHeaderOptions();
  return (
    <Stack.Navigator screenOptions={{ ...headerOptions, headerShown: false }}>
      <Stack.Screen name="TournamentsHome" component={TournamentsSearchScreen} />
      <Stack.Screen name="TournamentDetail" component={TournamentDetailScreen} options={{ headerShown: true, title: 'Torneo' }} />
      <Stack.Screen name="TournamentForm" component={TournamentFormScreen} options={{ headerShown: true, title: 'Torneo' }} />
      <Stack.Screen name="MyTournaments" component={MyTournamentsScreen} options={{ headerShown: true, title: 'Mis torneos' }} />
      <Stack.Screen name="TournamentInvitations" component={TournamentInvitationsScreen} options={{ headerShown: true, title: 'Convocar equipos' }} />
      <Stack.Screen name="TournamentBracket" component={TournamentBracketScreen} options={{ headerShown: true, title: 'Cuadro' }} />
      <Stack.Screen name="MatchResult" component={MatchResultFormScreen} options={{ headerShown: true, title: 'Cargar resultado' }} />
      <Stack.Screen name="MatchSchedule" component={MatchScheduleFormScreen} options={{ headerShown: true, title: 'Asignar horario' }} />
      <Stack.Screen name="TournamentStandings" component={TournamentStandingsScreen} options={{ headerShown: true, title: 'Tabla de posiciones' }} />
    </Stack.Navigator>
  );
}
