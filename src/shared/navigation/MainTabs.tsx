import { MaterialCommunityIcons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import { CourtsStack } from '../../courts/CourtsStack';
import { MatchesStack } from '../../matches/MatchesStack';
import { ProfileStack } from '../../players/ProfileStack';
import { PlaceholderScreen } from '../components/PlaceholderScreen';

export type MainTabsParamList = {
  Canchas: undefined;
  Encuentros: undefined;
  Equipos: undefined;
  Torneos: undefined;
  Perfil: undefined;
};

const Tab = createBottomTabNavigator<MainTabsParamList>();

type IconName = keyof typeof MaterialCommunityIcons.glyphMap;

const ICONO_POR_TAB: Record<keyof MainTabsParamList, IconName> = {
  Canchas: 'stadium-variant',
  Encuentros: 'soccer',
  Equipos: 'account-group',
  Torneos: 'trophy',
  Perfil: 'account-circle',
};

/** Shell principal una vez hay sesión — cada tab hoy es un placeholder que su capability reemplaza. */
export function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ color, size }) => (
          <MaterialCommunityIcons name={ICONO_POR_TAB[route.name as keyof MainTabsParamList]} color={color} size={size} />
        ),
      })}
    >
      <Tab.Screen name="Canchas" component={CourtsStack} />
      <Tab.Screen name="Encuentros" component={MatchesStack} />
      <Tab.Screen name="Equipos">{() => <PlaceholderScreen titulo="Equipos" />}</Tab.Screen>
      <Tab.Screen name="Torneos">{() => <PlaceholderScreen titulo="Torneos" />}</Tab.Screen>
      <Tab.Screen name="Perfil" component={ProfileStack} />
    </Tab.Navigator>
  );
}
