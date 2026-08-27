import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Controller, useForm } from 'react-hook-form';
import { ScrollView, StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';

import { ApiError } from '../shared/api/httpClient';
import { AppButton } from '../shared/components/Button';
import { AppTextField } from '../shared/components/Input';
import { spacing } from '../shared/theme/theme';
import type { AuthStackParamList } from './AuthStack';
import { useResetPassword } from './hooks/useResetPassword';

interface FormValues {
  token: string;
  newPassword: string;
  newPasswordConfirmacion: string;
}

/**
 * Spec "Confirmación de recuperación de contraseña con deep link": el campo token se prellena
 * desde route.params?.token cuando la app se abre vía golify://reset-password?token=..., pero
 * sigue editable para el caso de pegado manual (fallback del email, ver design.md D2 del backend).
 */
export function ResetPasswordScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AuthStackParamList, 'ResetPassword'>>();
  const route = useRoute<RouteProp<AuthStackParamList, 'ResetPassword'>>();
  const confirmar = useResetPassword();

  const {
    control,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<FormValues>({
    defaultValues: {
      token: route.params?.token ?? '',
      newPassword: '',
      newPasswordConfirmacion: '',
    },
  });

  const onSubmit = handleSubmit(async (valores) => {
    try {
      await confirmar.mutateAsync({ token: valores.token, newPassword: valores.newPassword });
    } catch {
      return;
    }
    navigation.navigate('Login');
  });

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text variant="headlineSmall" style={styles.titulo}>
        Nueva contraseña
      </Text>

      <Controller
        control={control}
        name="token"
        rules={{ required: true }}
        render={({ field }) => (
          <AppTextField
            testID="reset-password-token"
            label="Código de recuperación"
            value={field.value}
            onChangeText={field.onChange}
            autoCapitalize="none"
            error={!!errors.token}
            helperText={errors.token ? 'Pegá el código que recibiste por email.' : undefined}
          />
        )}
      />

      <Controller
        control={control}
        name="newPassword"
        rules={{ required: true, minLength: 8, maxLength: 72 }}
        render={({ field }) => (
          <AppTextField
            testID="reset-password-nueva"
            label="Nueva contraseña"
            value={field.value}
            onChangeText={field.onChange}
            secureTextEntry
            error={!!errors.newPassword}
            helperText={errors.newPassword ? 'La contraseña debe tener entre 8 y 72 caracteres.' : undefined}
          />
        )}
      />

      <Controller
        control={control}
        name="newPasswordConfirmacion"
        rules={{ required: true, validate: (valor) => valor === getValues('newPassword') }}
        render={({ field }) => (
          <AppTextField
            testID="reset-password-confirmacion"
            label="Confirmar nueva contraseña"
            value={field.value}
            onChangeText={field.onChange}
            secureTextEntry
            error={!!errors.newPasswordConfirmacion}
            helperText={errors.newPasswordConfirmacion ? 'Las contraseñas no coinciden.' : undefined}
          />
        )}
      />

      {confirmar.isError ? (
        <Text variant="bodyMedium" style={styles.mensajeError} testID="reset-password-error">
          {mensajeDeError(confirmar.error)}
        </Text>
      ) : null}

      <AppButton
        variant="primary"
        testID="reset-password-submit"
        onPress={onSubmit}
        loading={confirmar.isPending}
        disabled={confirmar.isPending}
      >
        Guardar nueva contraseña
      </AppButton>

      <AppButton variant="ghost" testID="reset-password-volver" onPress={() => navigation.navigate('Login')}>
        Volver a iniciar sesión
      </AppButton>
    </ScrollView>
  );
}

function mensajeDeError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return 'El código de recuperación no es válido o expiró. Solicitá uno nuevo.';
    }
    if (error.status === 400) {
      return 'La contraseña no cumple los requisitos mínimos.';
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
