import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { LoginScreen } from './LoginScreen';
import { RegistroScreen } from './RegistroScreen';

export type AuthStackParamList = {
  Login: undefined;
  Registro: undefined;
};

const Stack = createNativeStackNavigator<AuthStackParamList>();

/** Stack sin sesión — RootNavigator lo monta cuando sessionStore.sesion es null. */
export function AuthStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Registro" component={RegistroScreen} />
    </Stack.Navigator>
  );
}
