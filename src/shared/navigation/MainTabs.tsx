import { MaterialCommunityIcons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationProp, ParamListBase, useNavigation } from '@react-navigation/native';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Badge, IconButton, useTheme } from 'react-native-paper';

import { CourtsStack } from '../../courts/CourtsStack';
import { MatchesStack } from '../../matches/MatchesStack';
import { useUnreadCount } from '../../notifications/hooks/useUnreadCount';
import { ProfileStack } from '../../players/ProfileStack';
import { TeamsStack } from '../../teams/TeamsStack';
import { TournamentsStack } from '../../tournaments/TournamentsStack';
import { useSessionStore } from '../session/sessionStore';
import { spacing, typography } from '../theme/theme';

export type MainTabsParamList = {
  Canchas: undefined;
  Encuentros: undefined;
  Equipos: undefined;
  Torneos: undefined;
  Perfil: undefined;
};

const Tab = createBottomTabNavigator<MainTabsParamList>();

type IconName = keyof typeof MaterialCommunityIcons.glyphMap;

/** Iconos relleno (tab activa) vs. outline (tab inactiva) — la tab seleccionada nunca depende
 * solo del color, también cambia de forma (spec design-system: "Navegación visualmente
 * consistente"). `Encuentros` no tiene par outline en MaterialCommunityIcons; ahí la tab activa
 * se distingue por color + peso de tipografía del label (ver `tabBarLabel`). */
const ICONO_POR_TAB: Record<keyof MainTabsParamList, { focused: IconName; unfocused: IconName }> = {
  Canchas: { focused: 'stadium-variant', unfocused: 'stadium' },
  Encuentros: { focused: 'soccer', unfocused: 'soccer' },
  Equipos: { focused: 'account-group', unfocused: 'account-group-outline' },
  Torneos: { focused: 'trophy', unfocused: 'trophy-outline' },
  Perfil: { focused: 'account-circle', unfocused: 'account-circle-outline' },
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
        <View testID="campana-notificaciones-indicador" style={styles.indicador}>
          <Badge size={10} />
        </View>
      ) : null}
    </View>
  );
}

/** Shell principal una vez hay sesión — cada tab hoy es un placeholder que su capability reemplaza. */
export function MainTabs() {
  const theme = useTheme();
  // Espía `bienvenidaPendiente` una sola vez, sin limpiarlo (design.md D3/D4 de
  // integrate-registration-player-onboarding) — `MainTabs` se remonta por completo cuando
  // `sesion` pasa de null a no-null, así que este `useState(() => ...)` siempre ve el valor
  // vigente al momento del montaje. `MyProfileScreen` es quien lo consume (lee y limpia).
  const [tabInicial] = useState<keyof MainTabsParamList>(() =>
    useSessionStore.getState().bienvenidaPendiente ? 'Perfil' : 'Canchas',
  );

  return (
    <Tab.Navigator
      initialRouteName={tabInicial}
      screenOptions={({ route }) => ({
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.onSurfaceVariant,
        tabBarLabel: ({ focused, color, children }) => (
          <Text
            style={{
              color,
              fontSize: typography.label.fontSize,
              fontWeight: focused ? '700' : typography.label.fontWeight,
            }}
          >
            {children}
          </Text>
        ),
        tabBarIcon: ({ color, size, focused }) => {
          const iconos = ICONO_POR_TAB[route.name as keyof MainTabsParamList];
          return (
            <MaterialCommunityIcons
              name={focused ? iconos.focused : iconos.unfocused}
              color={color}
              size={size}
            />
          );
        },
        headerRight: () => <BotonNotificaciones />,
      })}
    >
      <Tab.Screen name="Canchas" component={CourtsStack} />
      <Tab.Screen name="Encuentros" component={MatchesStack} />
      <Tab.Screen name="Equipos" component={TeamsStack} />
      <Tab.Screen name="Torneos" component={TournamentsStack} />
      <Tab.Screen
        name="Perfil"
        component={ProfileStack}
        listeners={({ navigation }) => ({
          // Cada tab preserva su propio historial de navegación (comportamiento estándar de
          // React Navigation): si el usuario llegó antes a "Perfil" → "PlayerProfile" (ej. tocando
          // el nombre de un organizador/dueño de cancha desde otra tab) y luego vuelve a tocar el
          // ícono de esta tab, sin este listener seguiría viendo esa pantalla ajena en vez de la
          // propia. `navigate` a la ruta inicial ("MyProfile") ya presente en el stack lo devuelve
          // ahí (equivalente a popToTop), sin afectar la navegación cross-tab a PlayerProfile desde
          // otras pantallas (esa usa `navigate` directo, no pasa por este `tabPress`).
          tabPress: () => {
            navigation.navigate('Perfil', { screen: 'MyProfile' } as never);
          },
        })}
      />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  indicador: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
  },
});
