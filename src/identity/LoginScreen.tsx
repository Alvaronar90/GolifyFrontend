import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { Controller, useForm } from 'react-hook-form';
import { ScrollView, StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';

import { ApiError } from '../shared/api/httpClient';
import { AppButton } from '../shared/components/Button';
import { AppTextField } from '../shared/components/Input';
import { spacing } from '../shared/theme/theme';
import type { AuthStackParamList } from './AuthStack';
import { useLogin } from './hooks/useLogin';

interface FormValues {
  email: string;
  password: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AuthStackParamList, 'Login'>>();
  const login = useLogin();

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({ defaultValues: { email: '', password: '' } });

  const onSubmit = handleSubmit((valores) => {
    login.mutate(valores);
  });

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text variant="headlineSmall" style={styles.titulo}>
        Iniciar sesión
      </Text>

      <Controller
        control={control}
        name="email"
        rules={{ required: true, pattern: EMAIL_REGEX }}
        render={({ field }) => (
          <AppTextField
            testID="login-email"
            label="Email"
            value={field.value}
            onChangeText={field.onChange}
            autoCapitalize="none"
            keyboardType="email-address"
            error={!!errors.email}
            helperText={errors.email ? 'Ingresá un email válido.' : undefined}
          />
        )}
      />

      <Controller
        control={control}
        name="password"
        rules={{ required: true }}
        render={({ field }) => (
          <AppTextField
            testID="login-password"
            label="Contraseña"
            value={field.value}
            onChangeText={field.onChange}
            secureTextEntry
            error={!!errors.password}
            helperText={errors.password ? 'Ingresá tu contraseña.' : undefined}
          />
        )}
      />

      {login.isError ? (
        <Text variant="bodyMedium" style={styles.mensajeError}>
          {mensajeDeError(login.error)}
        </Text>
      ) : null}

      <AppButton
        variant="primary"
        testID="login-submit"
        onPress={onSubmit}
        loading={login.isPending}
        disabled={login.isPending}
      >
        Iniciar sesión
      </AppButton>

      <AppButton variant="ghost" testID="login-ir-registro" onPress={() => navigation.navigate('Registro')}>
        ¿No tenés cuenta? Registrate
      </AppButton>

      <AppButton variant="ghost" testID="login-olvide-password" onPress={() => navigation.navigate('ForgotPassword')}>
        ¿Olvidaste tu contraseña?
      </AppButton>
    </ScrollView>
  );
}

function mensajeDeError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return 'Email o contraseña incorrectos.';
    }
    if (error.status === 403) {
      return 'Esta cuenta está desactivada. Contactá a soporte.';
    }
  }
  return 'No se pudo conectar con el servidor. Revisá tu conexión e intentá de nuevo.';
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.lg,
    gap: spacing.sm,
  },
  titulo: {
    marginBottom: spacing.md,
  },
  mensajeError: {
    marginBottom: spacing.sm,
  },
});
