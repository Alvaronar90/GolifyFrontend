import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { MyProfileScreen } from './MyProfileScreen';
import { PlayerProfileScreen } from './PlayerProfileScreen';

export type ProfileStackParamList = {
  MyProfile: undefined;
  PlayerProfile: { usuarioId: string };
};

const Stack = createNativeStackNavigator<ProfileStackParamList>();

/** Stack anidado dentro de la tab "Perfil" — permite navegar a un perfil ajeno (PlayerProfile) sin
 * perder la barra de tabs. Módulos futuros (equipos, encuentros, invitaciones) navegan acá con
 * `usuarioId` una vez tengan listados reales de jugadores. */
export function ProfileStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="MyProfile" component={MyProfileScreen} />
      <Stack.Screen name="PlayerProfile" component={PlayerProfileScreen} options={{ headerShown: true, title: 'Perfil' }} />
    </Stack.Navigator>
  );
}
