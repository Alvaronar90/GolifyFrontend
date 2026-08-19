import DateTimePicker from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Button, HelperText, SegmentedButtons, Text, TextInput } from 'react-native-paper';

import { ApiError } from '../shared/api/httpClient';
import { spacing } from '../shared/theme/theme';
import { useLogin } from './hooks/useLogin';
import { useRegistro } from './hooks/useRegistro';
import type { Rol } from './api/types';

interface FormValues {
  email: string;
  password: string;
  fechaNacimiento: Date | null;
  rol: Rol;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function aFechaIso(fecha: Date): string {
  return fecha.toISOString().split('T')[0];
}

/** Registro (design.md D3 de add-identity-auth): éxito → inicia sesión automáticamente con las mismas credenciales. */
export function RegistroScreen() {
  const [mostrarSelectorFecha, setMostrarSelectorFecha] = useState(false);
  const registro = useRegistro();
  const login = useLogin();

  const {
    control,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<FormValues>({
    defaultValues: { email: '', password: '', fechaNacimiento: null, rol: 'JUGADOR_BASICO' },
  });

  const enviando = registro.isPending || login.isPending;
  const error = registro.error ?? login.error;

  const onSubmit = handleSubmit(async (valores) => {
    if (!valores.fechaNacimiento) {
      return;
    }
    try {
      await registro.mutateAsync({
        email: valores.email,
        password: valores.password,
        rol: valores.rol,
        fechaNacimiento: aFechaIso(valores.fechaNacimiento),
      });
      await login.mutateAsync({ email: valores.email, password: valores.password });
    } catch {
      // El error ya queda reflejado en registro.error/login.error (mostrado más abajo); evita que
      // el rechazo de mutateAsync quede como una promesa no manejada en el onPress del botón.
    }
  });

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text variant="headlineSmall" style={styles.titulo}>
        Crear cuenta
      </Text>

      <Controller
        control={control}
        name="email"
        rules={{ required: true, pattern: EMAIL_REGEX }}
        render={({ field }) => (
          <View style={styles.campo}>
            <TextInput
              testID="registro-email"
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
        rules={{ required: true, minLength: 8, maxLength: 72 }}
        render={({ field }) => (
          <View style={styles.campo}>
            <TextInput
              testID="registro-password"
              label="Contraseña"
              value={field.value}
              onChangeText={field.onChange}
              secureTextEntry
              error={!!errors.password}
            />
            <HelperText type="error" visible={!!errors.password}>
              La contraseña debe tener entre 8 y 72 caracteres.
            </HelperText>
          </View>
        )}
      />

      <Controller
        control={control}
        name="fechaNacimiento"
        rules={{ required: true, validate: (valor) => !!valor && valor < new Date() }}
        render={({ field }) => (
          <View style={styles.campo}>
            <Button testID="registro-fecha" mode="outlined" onPress={() => setMostrarSelectorFecha(true)}>
              {field.value ? field.value.toLocaleDateString() : 'Seleccionar fecha de nacimiento'}
            </Button>
            <HelperText type="error" visible={!!errors.fechaNacimiento}>
              Ingresá una fecha de nacimiento válida (pasada).
            </HelperText>
            {mostrarSelectorFecha ? (
              <DateTimePicker
                value={field.value ?? new Date(2000, 0, 1)}
                mode="date"
                maximumDate={new Date()}
                onChange={(_evento, fechaSeleccionada) => {
                  setMostrarSelectorFecha(false);
                  if (fechaSeleccionada) {
                    field.onChange(fechaSeleccionada);
                  }
                }}
              />
            ) : null}
          </View>
        )}
      />

      <Controller
        control={control}
        name="rol"
        render={({ field }) => (
          <View style={styles.campo}>
            <SegmentedButtons
              value={field.value}
              onValueChange={(valor) => field.onChange(valor as Rol)}
              buttons={[
                { value: 'JUGADOR_BASICO', label: 'Jugador' },
                { value: 'DUENO_CANCHA', label: 'Dueño de cancha' },
              ]}
            />
          </View>
        )}
      />

      {error ? (
        <Text variant="bodyMedium" style={styles.mensajeError}>
          {mensajeDeError(error, getValues('email'))}
        </Text>
      ) : null}

      <Button testID="registro-submit" mode="contained" onPress={onSubmit} loading={enviando} disabled={enviando}>
        Crear cuenta
      </Button>
    </ScrollView>
  );
}

function mensajeDeError(error: unknown, email: string): string {
  if (error instanceof ApiError && error.status === 409) {
    return `El email ${email} ya está registrado.`;
  }
  return 'No se pudo completar el registro. Revisá tu conexión e intentá de nuevo.';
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
