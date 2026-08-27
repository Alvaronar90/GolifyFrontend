import { Controller, useForm } from 'react-hook-form';
import { ScrollView, StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';

import { ApiError } from '../shared/api/httpClient';
import { AppButton } from '../shared/components/Button';
import { AppTextField } from '../shared/components/Input';
import { spacing } from '../shared/theme/theme';
import { useChangePassword } from './hooks/useChangePassword';

interface FormValues {
  currentPassword: string;
  newPassword: string;
  newPasswordConfirmacion: string;
}

/**
 * Spec "Cambio de contraseña autenticado": en éxito, useChangePassword ya limpia la sesión local
 * (el backend revocó todas las sesiones del lado servidor) — RootNavigator reacciona solo y vuelve
 * a AuthStack > Login, así que esta pantalla no navega manualmente, solo muestra el mensaje.
 */
export function ChangePasswordScreen() {
  const cambiar = useChangePassword();

  const {
    control,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<FormValues>({
    defaultValues: { currentPassword: '', newPassword: '', newPasswordConfirmacion: '' },
  });

  const onSubmit = handleSubmit((valores) => {
    cambiar.mutate({ currentPassword: valores.currentPassword, newPassword: valores.newPassword });
  });

  if (cambiar.isSuccess) {
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <Text variant="bodyMedium" testID="change-password-mensaje-exito">
          Contraseña actualizada. Iniciá sesión de nuevo con tu nueva contraseña.
        </Text>
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text variant="headlineSmall" style={styles.titulo}>
        Cambiar contraseña
      </Text>

      <Controller
        control={control}
        name="currentPassword"
        rules={{ required: true }}
        render={({ field }) => (
          <AppTextField
            testID="change-password-actual"
            label="Contraseña actual"
            value={field.value}
            onChangeText={field.onChange}
            secureTextEntry
            error={!!errors.currentPassword}
            helperText={errors.currentPassword ? 'Ingresá tu contraseña actual.' : undefined}
          />
        )}
      />

      <Controller
        control={control}
        name="newPassword"
        rules={{ required: true, minLength: 8, maxLength: 72 }}
        render={({ field }) => (
          <AppTextField
            testID="change-password-nueva"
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
            testID="change-password-confirmacion"
            label="Confirmar nueva contraseña"
            value={field.value}
            onChangeText={field.onChange}
            secureTextEntry
            error={!!errors.newPasswordConfirmacion}
            helperText={errors.newPasswordConfirmacion ? 'Las contraseñas no coinciden.' : undefined}
          />
        )}
      />

      {cambiar.isError ? (
        <Text variant="bodyMedium" style={styles.mensajeError} testID="change-password-error">
          {mensajeDeError(cambiar.error)}
        </Text>
      ) : null}

      <AppButton
        variant="primary"
        testID="change-password-submit"
        onPress={onSubmit}
        loading={cambiar.isPending}
        disabled={cambiar.isPending}
      >
        Cambiar contraseña
      </AppButton>
    </ScrollView>
  );
}

function mensajeDeError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return 'La contraseña actual no es correcta.';
    }
    if (error.status === 400) {
      return 'La nueva contraseña no cumple los requisitos mínimos.';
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
