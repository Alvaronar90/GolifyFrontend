import { Controller, useForm } from 'react-hook-form';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Button, HelperText, Text, TextInput } from 'react-native-paper';

import { ApiError } from '../shared/api/httpClient';
import { spacing } from '../shared/theme/theme';
import { useLogin } from './hooks/useLogin';

interface FormValues {
  email: string;
  password: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginScreen() {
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
          <View style={styles.campo}>
            <TextInput
              testID="login-email"
              label="Email"
              value={field.value}
              onChangeText={field.onChange}
              autoCapitalize="none"
              keyboardType="email-address"
              error={!!errors.email}
            />
            <HelperText type="error" visible={!!errors.email}>
              Ingresá un email válido.
            </HelperText>
          </View>
        )}
      />

      <Controller
        control={control}
        name="password"
        rules={{ required: true }}
        render={({ field }) => (
          <View style={styles.campo}>
            <TextInput
              testID="login-password"
              label="Contraseña"
              value={field.value}
              onChangeText={field.onChange}
              secureTextEntry
              error={!!errors.password}
            />
            <HelperText type="error" visible={!!errors.password}>
              Ingresá tu contraseña.
            </HelperText>
          </View>
        )}
      />

      {login.isError ? (
        <Text variant="bodyMedium" style={styles.mensajeError}>
          {mensajeDeError(login.error)}
        </Text>
      ) : null}

      <Button testID="login-submit" mode="contained" onPress={onSubmit} loading={login.isPending} disabled={login.isPending}>
        Iniciar sesión
      </Button>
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
  campo: {
    marginBottom: spacing.xs,
  },
  mensajeError: {
    marginBottom: spacing.sm,
  },
});
