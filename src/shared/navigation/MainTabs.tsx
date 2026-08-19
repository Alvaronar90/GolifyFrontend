import { MaterialCommunityIcons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationProp, ParamListBase, useNavigation } from '@react-navigation/native';
import { View } from 'react-native';
import { Badge, IconButton } from 'react-native-paper';

import { CourtsStack } from '../../courts/CourtsStack';
import { MatchesStack } from '../../matches/MatchesStack';
import { useUnreadCount } from '../../notifications/hooks/useUnreadCount';
import { ProfileStack } from '../../players/ProfileStack';
import { TeamsStack } from '../../teams/TeamsStack';
import { TournamentsStack } from '../../tournaments/TournamentsStack';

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

/** Campana de notificaciones en el header de cada tab (IA acordada desde add-players-core: no es
 * una tab propia). Navega cross-tab a `Perfil` → `Notifications`, mismo patrón ya usado por
 * `courts`/`bookings`/`matches`/`tournaments` para enlazar a otra tab por id. */
function BotonNotificaciones() {
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const { hayNoLeidas } = useUnreadCount();

  return (
    <View testID="campana-notificaciones">
      <IconButton testID="campana-notificaciones-boton" icon="bell-outline" onPress={() => navigation.navigate('Perfil', { screen: 'Notifications' } as never)} />
      {hayNoLeidas ? (
        <View testID="campana-notificaciones-indicador" style={{ position: 'absolute', top: 8, right: 8 }}>
          <Badge size={10} />
        </View>
      ) : null}
    </View>
  );
}

/** Shell principal una vez hay sesión — cada tab hoy es un placeholder que su capability reemplaza. */
export function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ color, size }) => (
          <MaterialCommunityIcons name={ICONO_POR_TAB[route.name as keyof MainTabsParamList]} color={color} size={size} />
        ),
        headerRight: () => <BotonNotificaciones />,
      })}
    >
      <Tab.Screen name="Canchas" component={CourtsStack} />
      <Tab.Screen name="Encuentros" component={MatchesStack} />
      <Tab.Screen name="Equipos" component={TeamsStack} />
      <Tab.Screen name="Torneos" component={TournamentsStack} />
      <Tab.Screen name="Perfil" component={ProfileStack} />
    </Tab.Navigator>
  );
}
