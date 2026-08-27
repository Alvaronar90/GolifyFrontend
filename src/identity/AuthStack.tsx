import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { ForgotPasswordScreen } from './ForgotPasswordScreen';
import { LoginScreen } from './LoginScreen';
import { RegistroScreen } from './RegistroScreen';
import { ResetPasswordScreen } from './ResetPasswordScreen';

export type AuthStackParamList = {
  Login: undefined;
  Registro: undefined;
  ForgotPassword: undefined;
  /** `token` viene prellenado cuando la app se abre vía el deep link de recuperación
   * (golify://reset-password?token=...); undefined si se navega manualmente. */
  ResetPassword: { token?: string } | undefined;
};

const Stack = createNativeStackNavigator<AuthStackParamList>();

/** Stack sin sesión — RootNavigator lo monta cuando sessionStore.sesion es null. */
export function AuthStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Registro" component={RegistroScreen} />
      <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
      <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} />
    </Stack.Navigator>
  );
}
