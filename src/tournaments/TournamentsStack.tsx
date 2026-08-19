import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { MyTournamentsScreen } from './MyTournamentsScreen';
import { TournamentDetailScreen } from './TournamentDetailScreen';
import { TournamentFormScreen } from './TournamentFormScreen';
import { TournamentInvitationsScreen } from './TournamentInvitationsScreen';
import { TournamentsSearchScreen } from './TournamentsSearchScreen';

export type TournamentsStackParamList = {
  TournamentsHome: undefined;
  TournamentDetail: { tournamentId: string };
  TournamentForm: { tournamentId?: string };
  MyTournaments: undefined;
  TournamentInvitations: { tournamentId: string };
};

const Stack = createNativeStackNavigator<TournamentsStackParamList>();

/** Stack anidado dentro de la tab "Torneos" — mismo patrón que CourtsStack/MatchesStack/TeamsStack. */
export function TournamentsStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="TournamentsHome" component={TournamentsSearchScreen} />
      <Stack.Screen name="TournamentDetail" component={TournamentDetailScreen} options={{ headerShown: true, title: 'Torneo' }} />
      <Stack.Screen name="TournamentForm" component={TournamentFormScreen} options={{ headerShown: true, title: 'Torneo' }} />
      <Stack.Screen name="MyTournaments" component={MyTournamentsScreen} options={{ headerShown: true, title: 'Mis torneos' }} />
      <Stack.Screen name="TournamentInvitations" component={TournamentInvitationsScreen} options={{ headerShown: true, title: 'Convocar equipos' }} />
    </Stack.Navigator>
  );
}
