import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { useAppHeaderOptions } from '../shared/navigation/headerOptions';
import { MyTeamsScreen } from './MyTeamsScreen';
import { TeamDetailScreen } from './TeamDetailScreen';
import { TeamFormScreen } from './TeamFormScreen';
import { TeamInvitationsScreen } from './TeamInvitationsScreen';
import { TeamsSearchScreen } from './TeamsSearchScreen';

export type TeamsStackParamList = {
  TeamsHome: undefined;
  TeamDetail: { teamId: string };
  TeamForm: { teamId?: string };
  MyTeams: undefined;
  TeamInvitations: { teamId: string };
};

const Stack = createNativeStackNavigator<TeamsStackParamList>();

/** Stack anidado dentro de la tab "Equipos" — mismo patrón que CourtsStack/MatchesStack. */
export function TeamsStack() {
  const headerOptions = useAppHeaderOptions();
  return (
    <Stack.Navigator screenOptions={{ ...headerOptions, headerShown: false }}>
      <Stack.Screen name="TeamsHome" component={TeamsSearchScreen} />
      <Stack.Screen name="TeamDetail" component={TeamDetailScreen} options={{ headerShown: true, title: 'Equipo' }} />
      <Stack.Screen name="TeamForm" component={TeamFormScreen} options={{ headerShown: true, title: 'Equipo' }} />
      <Stack.Screen name="MyTeams" component={MyTeamsScreen} options={{ headerShown: true, title: 'Mis equipos' }} />
      <Stack.Screen name="TeamInvitations" component={TeamInvitationsScreen} options={{ headerShown: true, title: 'Invitar miembros' }} />
    </Stack.Navigator>
  );
}
