import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { ScrollView, StyleSheet, View } from 'react-native';
import { HelperText, SegmentedButtons, Text } from 'react-native-paper';

import { enviarSolicitudDueno } from '../courts/api/courtsApi';
import { UbicacionSelect, type UbicacionValue } from '../locations/components/UbicacionSelect';
import { SelectorGeneroJuego, type SelectorGeneroJuegoValue } from '../players/components/SelectorGeneroJuego';
import { useUpdatePlayerMe } from '../players/hooks/useUpdatePlayerMe';
import type { GeneroBase } from '../players/api/types';
import { CampoFecha } from '../shared/components/CampoFecha';
import { ApiError } from '../shared/api/httpClient';
import { AppButton } from '../shared/components/Button';
import { AppTextField } from '../shared/components/Input';
import { useSessionStore } from '../shared/session/sessionStore';
import { spacing } from '../shared/theme/theme';
import type { AuthStackParamList } from './AuthStack';
import { useLogin } from './hooks/useLogin';
import { useRegistro } from './hooks/useRegistro';
import type { Rol } from './api/types';

interface FormValues {
  email: string;
  password: string;
  passwordConfirmacion: string;
  fechaNacimiento: Date | null;
  rol: Rol;
  nombre: string;
  generoBase: GeneroBase | null;
  juegaMixto: boolean;
  departamentoId: number | null;
  municipioId: number | null;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function aFechaIso(fecha: Date): string {
  return fecha.toISOString().split('T')[0];
}

/**
 * Registro combinado (design.md de integrate-registration-player-onboarding): además del
 * auto-login ya existente (design.md D3 de add-identity-auth), encadena un tercer paso que guarda
 * nombre/género de juego/ubicación en el perfil de jugador. Sin campo de nivel — nunca formó
 * parte del registro (D7 del backend).
 */
export function RegistroScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AuthStackParamList, 'Registro'>>();
  const registro = useRegistro();
  const login = useLogin();
  const actualizarPerfil = useUpdatePlayerMe();
  const setBienvenidaPendiente = useSessionStore((state) => state.setBienvenidaPendiente);

  const {
    control,
    handleSubmit,
    getValues,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    defaultValues: {
      email: '',
      password: '',
      passwordConfirmacion: '',
      fechaNacimiento: null,
      rol: 'JUGADOR_BASICO',
      nombre: '',
      generoBase: null,
      juegaMixto: false,
      departamentoId: null,
      municipioId: null,
    },
  });

  const generoBase = useWatch({ control, name: 'generoBase' });
  const juegaMixto = useWatch({ control, name: 'juegaMixto' });
  const departamentoId = useWatch({ control, name: 'departamentoId' });
  const municipioId = useWatch({ control, name: 'municipioId' });

  const enviando = registro.isPending || login.isPending || actualizarPerfil.isPending;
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
    } catch {
      // El error ya queda reflejado en registro.error (mostrado más abajo).
      return;
    }

    // D3 de design.md: marcar el flag ANTES de login.mutateAsync — `setSesion` (dentro de
    // useLogin().onSuccess) dispara el swap de AuthStack a MainTabs, y el flag ya debe ser `true`
    // para cuando eso ocurra, sin importar cuánto tarde el tercer paso de abajo.
    setBienvenidaPendiente(true);
    try {
      await login.mutateAsync({ email: valores.email, password: valores.password });
    } catch {
      // El registro ya se completó pero el login falló: no dejar una bienvenida pendiente
      // "huérfana" que aparecería en un login manual posterior.
      setBienvenidaPendiente(false);
      return;
    }

    try {
      await actualizarPerfil.mutateAsync({
        nombre: valores.nombre,
        generoBase: valores.generoBase,
        juegaMixto: valores.juegaMixto,
        departamentoId: valores.departamentoId,
        municipioId: valores.municipioId,
      });
    } catch {
      // D5 de design.md: un fallo de este paso no bloquea el registro/login ya completados — el
      // banner "completa tu perfil" de MyProfileScreen ya comunica que falta terminar el perfil.
    }

    if (valores.rol === 'DUENO_CANCHA') {
      try {
        await enviarSolicitudDueno();
      } catch {
        // D1 de design.md (add-court-owner-approval): un fallo acá no bloquea el registro ya
        // completado — MyCourtsScreen ya ofrece el envío manual como red de seguridad.
      }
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
          <AppTextField
            testID="registro-email"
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
        rules={{ required: true, minLength: 8, maxLength: 72 }}
        render={({ field }) => (
          <AppTextField
            testID="registro-password"
            label="Contraseña"
            value={field.value}
            onChangeText={field.onChange}
            secureTextEntry
            error={!!errors.password}
            helperText={errors.password ? 'La contraseña debe tener entre 8 y 72 caracteres.' : undefined}
          />
        )}
      />

      <Controller
        control={control}
        name="passwordConfirmacion"
        rules={{ required: true, validate: (valor) => valor === getValues('password') }}
        render={({ field }) => (
          <AppTextField
            testID="registro-password-confirmacion"
            label="Confirmar contraseña"
            value={field.value}
            onChangeText={field.onChange}
            secureTextEntry
            error={!!errors.passwordConfirmacion}
            helperText={errors.passwordConfirmacion ? 'Las contraseñas no coinciden.' : undefined}
          />
        )}
      />

      <Controller
        control={control}
        name="fechaNacimiento"
        rules={{ required: true, validate: (valor) => !!valor && valor < new Date() }}
        render={({ field }) => (
          <View style={styles.campo}>
            <CampoFecha
              testID="registro-fecha"
              modo="date"
              valor={field.value}
              onCambiar={field.onChange}
              etiquetaVacia="Seleccionar fecha de nacimiento"
              maximumDate={new Date()}
              valorInicial={new Date(2000, 0, 1)}
            />
            <HelperText type="error" visible={!!errors.fechaNacimiento}>
              Ingresá una fecha de nacimiento válida (pasada).
            </HelperText>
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

      <Controller
        control={control}
        name="nombre"
        rules={{ required: true }}
        render={({ field }) => (
          <AppTextField
            testID="registro-nombre"
            label="Nombre"
            value={field.value}
            onChangeText={field.onChange}
            error={!!errors.nombre}
            helperText={errors.nombre ? 'El nombre es obligatorio.' : undefined}
          />
        )}
      />

      <SelectorGeneroJuego
        value={{ generoBase, juegaMixto }}
        onChange={(valor: SelectorGeneroJuegoValue) => {
          setValue('generoBase', valor.generoBase);
          setValue('juegaMixto', valor.juegaMixto);
        }}
      />

      <UbicacionSelect
        value={{ departamentoId, municipioId }}
        onChange={(valor: UbicacionValue) => {
          setValue('departamentoId', valor.departamentoId);
          setValue('municipioId', valor.municipioId);
        }}
      />

      {error ? (
        <Text variant="bodyMedium" style={styles.mensajeError}>
          {mensajeDeError(error, getValues('email'))}
        </Text>
      ) : null}

      <AppButton
        variant="primary"
        testID="registro-submit"
        onPress={onSubmit}
        loading={enviando}
        disabled={enviando}
      >
        Crear cuenta
      </AppButton>

      <AppButton variant="ghost" testID="registro-ir-login" onPress={() => navigation.navigate('Login')}>
        ¿Ya tenés cuenta? Iniciá sesión
      </AppButton>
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
