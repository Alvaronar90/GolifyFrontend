import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { Controller, useForm } from 'react-hook-form';
import { ScrollView, StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';

import { AppButton } from '../shared/components/Button';
import { AppTextField } from '../shared/components/Input';
import { spacing } from '../shared/theme/theme';
import type { AuthStackParamList } from './AuthStack';
import { useForgotPassword } from './hooks/useForgotPassword';

interface FormValues {
  email: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Spec "Solicitud de recuperación de contraseña": el mensaje de éxito es SIEMPRE el mismo, exista
 * o no una cuenta con ese email — el backend responde igual (200/204) en ambos casos por diseño,
 * la UI no debe intentar distinguirlos.
 */
export function ForgotPasswordScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AuthStackParamList, 'ForgotPassword'>>();
  const solicitar = useForgotPassword();

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({ defaultValues: { email: '' } });

  const onSubmit = handleSubmit((valores) => {
    solicitar.mutate(valores);
  });

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text variant="headlineSmall" style={styles.titulo}>
        Olvidé mi contraseña
      </Text>

      {solicitar.isSuccess ? (
        <Text variant="bodyMedium" testID="forgot-password-mensaje-exito">
          Si existe una cuenta con ese email, te enviamos instrucciones para recuperar tu
          contraseña.
        </Text>
      ) : (
        <>
          <Text variant="bodyMedium" style={styles.descripcion}>
            Ingresá tu email y te enviaremos un enlace para elegir una nueva contraseña.
          </Text>

          <Controller
            control={control}
            name="email"
            rules={{ required: true, pattern: EMAIL_REGEX }}
            render={({ field }) => (
              <AppTextField
                testID="forgot-password-email"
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

          {solicitar.isError ? (
            <Text variant="bodyMedium" style={styles.mensajeError} testID="forgot-password-error">
              No se pudo conectar con el servidor. Revisá tu conexión e intentá de nuevo.
            </Text>
          ) : null}

          <AppButton
            variant="primary"
            testID="forgot-password-submit"
            onPress={onSubmit}
            loading={solicitar.isPending}
            disabled={solicitar.isPending}
          >
            Enviar
          </AppButton>
        </>
      )}

      <AppButton variant="ghost" testID="forgot-password-volver" onPress={() => navigation.navigate('Login')}>
        Volver a iniciar sesión
      </AppButton>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.lg,
    gap: spacing.sm,
  },
  titulo: {
    marginBottom: spacing.md,
  },
  descripcion: {
    marginBottom: spacing.sm,
  },
  mensajeError: {
    marginBottom: spacing.sm,
  },
});
