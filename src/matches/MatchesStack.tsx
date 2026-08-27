import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { SentInvitationsScreen } from '../invitations/SentInvitationsScreen';
import { useAppHeaderOptions } from '../shared/navigation/headerOptions';
import { MatchCreateScreen } from './MatchCreateScreen';
import { MatchDetailScreen } from './MatchDetailScreen';
import { MatchesSearchScreen } from './MatchesSearchScreen';
import { MyMatchesScreen } from './MyMatchesScreen';

export type MatchesStackParamList = {
  MatchesHome: undefined;
  MatchDetail: { encuentroId: string };
  MatchCreate: { reservaId?: string };
  MyMatches: undefined;
  SentInvitations: { encuentroId: string };
};

const Stack = createNativeStackNavigator<MatchesStackParamList>();

/** Stack anidado dentro de la tab "Encuentros" — mismo patrón que CourtsStack/ProfileStack. */
export function MatchesStack() {
  const headerOptions = useAppHeaderOptions();
  return (
    <Stack.Navigator screenOptions={{ ...headerOptions, headerShown: false }}>
      <Stack.Screen name="MatchesHome" component={MatchesSearchScreen} />
      <Stack.Screen name="MatchDetail" component={MatchDetailScreen} options={{ headerShown: true, title: 'Encuentro' }} />
      <Stack.Screen name="MatchCreate" component={MatchCreateScreen} options={{ headerShown: true, title: 'Crear encuentro' }} />
      <Stack.Screen name="MyMatches" component={MyMatchesScreen} options={{ headerShown: true, title: 'Mis encuentros' }} />
      <Stack.Screen name="SentInvitations" component={SentInvitationsScreen} options={{ headerShown: true, title: 'Convocar jugadores' }} />
    </Stack.Navigator>
  );
}
