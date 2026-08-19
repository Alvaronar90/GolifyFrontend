import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { Avatar, Button, HelperText, SegmentedButtons, Text, TextInput } from 'react-native-paper';

import { ApiError } from '../shared/api/httpClient';
import { useLogout } from '../identity/hooks/useLogout';
import { useSessionStore } from '../shared/session/sessionStore';
import { spacing } from '../shared/theme/theme';
import { usePlayerMe } from './hooks/usePlayerMe';
import { usePlayerPhotoUpload } from './hooks/usePlayerPhotoUpload';
import { useUpdatePlayerMe } from './hooks/useUpdatePlayerMe';
import type { NivelPreferido } from './api/types';
import type { ProfileStackParamList } from './ProfileStack';

interface FormValues {
  nombre: string;
  ciudad: string;
  departamento: string;
  nivelPreferido: NivelPreferido | '';
}

const VALORES_VACIOS: FormValues = { nombre: '', ciudad: '', departamento: '', nivelPreferido: '' };

/** Pantalla "Mi perfil" (players). Reemplaza al placeholder de identity — el botón de logout se
 * incorpora acá en vez de duplicarse (tasks.md 6.1). */
export function MyProfileScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<ProfileStackParamList, 'MyProfile'>>();
  const rol = useSessionStore((state) => state.sesion?.rol);
  const perfilQuery = usePlayerMe();
  const actualizar = useUpdatePlayerMe();
  const subirFoto = usePlayerPhotoUpload();
  const logout = useLogout();

  const [errorFoto, setErrorFoto] = useState<string | null>(null);
  const perfilYaCargado = useRef(false);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({ defaultValues: VALORES_VACIOS });

  useEffect(() => {
    if (perfilQuery.data && !perfilYaCargado.current) {
      reset({
        nombre: perfilQuery.data.nombre ?? '',
        ciudad: perfilQuery.data.ciudad ?? '',
        departamento: perfilQuery.data.departamento ?? '',
        nivelPreferido: perfilQuery.data.nivelPreferido ?? '',
      });
      perfilYaCargado.current = true;
    }
  }, [perfilQuery.data, reset]);

  if (perfilQuery.isLoading) {
    return (
      <View style={styles.centro} testID="perfil-cargando">
        <ActivityIndicator size="large" />
      </View>
    );
  }

  const perfilCompletado = !!perfilQuery.data?.nombre;

  const onSubmit = handleSubmit(async (valores) => {
    try {
      await actualizar.mutateAsync({
        nombre: valores.nombre,
        ciudad: valores.ciudad || undefined,
        departamento: valores.departamento || undefined,
        nivelPreferido: valores.nivelPreferido || undefined,
      });
    } catch {
      // El error ya queda reflejado en actualizar.error, mostrado más abajo.
    }
  });

  async function elegirYSubirFoto() {
    setErrorFoto(null);
    const permiso = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permiso.granted) {
      setErrorFoto('Necesitamos acceso a tus fotos para cambiar la imagen de perfil.');
      return;
    }
    const resultado = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
    });
    const activo = resultado.canceled ? null : resultado.assets?.[0];
    if (!activo) {
      return;
    }
    try {
      await subirFoto.mutateAsync({
        uri: activo.uri,
        nombre: activo.fileName ?? 'foto-perfil.jpg',
        tipo: activo.mimeType ?? 'image/jpeg',
      });
    } catch {
      // El error ya queda reflejado en subirFoto.error, mostrado más abajo.
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text variant="headlineSmall" style={styles.titulo}>
        Mi perfil
      </Text>

      {!perfilCompletado ? (
        <Text variant="bodyMedium" style={styles.avisoIncompleto} testID="perfil-incompleto">
          Completa tu perfil para que otros jugadores puedan verte.
        </Text>
      ) : null}

      <View style={styles.fotoContainer}>
        {perfilQuery.data?.fotoUrl ? (
          <Avatar.Image testID="perfil-foto" size={96} source={{ uri: perfilQuery.data.fotoUrl }} />
        ) : (
          <Avatar.Icon testID="perfil-foto-placeholder" size={96} icon="account" />
        )}
        <Button
          testID="perfil-cambiar-foto"
          mode="outlined"
          onPress={elegirYSubirFoto}
          loading={subirFoto.isPending}
          disabled={!perfilCompletado || subirFoto.isPending}
          style={styles.botonFoto}
        >
          Cambiar foto
        </Button>
        {!perfilCompletado ? (
          <HelperText type="info" visible>
            Guardá tu nombre para poder subir una foto.
          </HelperText>
        ) : null}
        {errorFoto ? (
          <HelperText type="error" visible>
            {errorFoto}
          </HelperText>
        ) : null}
        {subirFoto.isError ? (
          <HelperText type="error" visible>
            {mensajeErrorFoto(subirFoto.error)}
          </HelperText>
        ) : null}
      </View>

      {typeof perfilQuery.data?.edad === 'number' ? (
        <Text variant="bodyMedium" style={styles.edad}>
          Edad: {perfilQuery.data.edad} años
        </Text>
      ) : null}

      <Controller
        control={control}
        name="nombre"
        rules={{ required: true }}
        render={({ field }) => (
          <View style={styles.campo}>
            <TextInput
              testID="perfil-nombre"
              label="Nombre"
              value={field.value}
              onChangeText={field.onChange}
              error={!!errors.nombre}
            />
            <HelperText type="error" visible={!!errors.nombre}>
              El nombre es obligatorio.
            </HelperText>
          </View>
        )}
      />

      <Controller
        control={control}
        name="ciudad"
        render={({ field }) => (
          <View style={styles.campo}>
            <TextInput testID="perfil-ciudad" label="Ciudad" value={field.value} onChangeText={field.onChange} />
          </View>
        )}
      />

      <Controller
        control={control}
        name="departamento"
        render={({ field }) => (
          <View style={styles.campo}>
            <TextInput
              testID="perfil-departamento"
              label="Departamento"
              value={field.value}
              onChangeText={field.onChange}
            />
          </View>
        )}
      />

      <Controller
        control={control}
        name="nivelPreferido"
        render={({ field }) => (
          <View style={styles.campo}>
            <SegmentedButtons
              value={field.value}
              onValueChange={(valor) => field.onChange(valor as NivelPreferido)}
              buttons={[
                { value: 'PRINCIPIANTE', label: 'Principiante' },
                { value: 'INTERMEDIO', label: 'Intermedio' },
                { value: 'AVANZADO', label: 'Avanzado' },
              ]}
            />
          </View>
        )}
      />

      {actualizar.isError ? (
        <Text variant="bodyMedium" style={styles.mensajeError}>
          No se pudo guardar el perfil. Revisá tu conexión e intentá de nuevo.
        </Text>
      ) : null}

      <Button
        testID="perfil-guardar"
        mode="contained"
        onPress={onSubmit}
        loading={actualizar.isPending}
        disabled={actualizar.isPending}
        style={styles.boton}
      >
        Guardar
      </Button>

      <Button testID="perfil-mis-invitaciones" mode="outlined" onPress={() => navigation.navigate('InvitationsInbox')} style={styles.boton}>
        Mis invitaciones
      </Button>

      <Button testID="perfil-mi-plan" mode="outlined" onPress={() => navigation.navigate('MySubscription')} style={styles.boton}>
        Mi plan
      </Button>

      {rol === 'ADMIN' ? (
        <Button testID="perfil-admin-suscripciones" mode="outlined" onPress={() => navigation.navigate('SubscriptionsAdmin')} style={styles.boton}>
          Administrar suscripciones
        </Button>
      ) : null}

      <Button mode="text" onPress={() => logout.mutate()} loading={logout.isPending} style={styles.boton}>
        Cerrar sesión
      </Button>
    </ScrollView>
  );
}

function mensajeErrorFoto(error: unknown): string {
  if (error instanceof ApiError && error.status === 400) {
    return 'El archivo no es una imagen soportada o supera el tamaño máximo permitido.';
  }
  return 'No se pudo subir la foto. Revisá tu conexión e intentá de nuevo.';
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.lg,
    gap: spacing.sm,
  },
  centro: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  titulo: {
    marginBottom: spacing.md,
  },
  avisoIncompleto: {
    marginBottom: spacing.md,
  },
  fotoContainer: {
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  botonFoto: {
    marginTop: spacing.sm,
  },
  edad: {
    marginBottom: spacing.md,
  },
  campo: {
    marginBottom: spacing.xs,
  },
  mensajeError: {
    marginBottom: spacing.sm,
  },
  boton: {
    marginTop: spacing.sm,
  },
});
