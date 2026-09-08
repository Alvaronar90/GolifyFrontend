import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Avatar, HelperText, SegmentedButtons, Text } from 'react-native-paper';

import { useAdminCourtsSummary } from '../admin/hooks/useAdminCourtsSummary';
import { useAdminPlayersSummary } from '../admin/hooks/useAdminPlayersSummary';
import { UbicacionSelect, type UbicacionValue } from '../locations/components/UbicacionSelect';
import { ApiError } from '../shared/api/httpClient';
import { useLogout } from '../identity/hooks/useLogout';
import { AppButton } from '../shared/components/Button';
import { AppCard } from '../shared/components/Card';
import { AppModal } from '../shared/components/AppModal';
import { AppTextField } from '../shared/components/Input';
import { ErrorState } from '../shared/components/ErrorState';
import { LoadingState } from '../shared/components/LoadingState';
import { useSessionStore } from '../shared/session/sessionStore';
import { spacing } from '../shared/theme/theme';
import { SelectorGeneroJuego, type SelectorGeneroJuegoValue } from './components/SelectorGeneroJuego';
import { usePlayerMe } from './hooks/usePlayerMe';
import { usePlayerPhotoUpload } from './hooks/usePlayerPhotoUpload';
import { useUpdatePlayerMe } from './hooks/useUpdatePlayerMe';
import type { GeneroBase, NivelPreferido } from './api/types';
import type { ProfileStackParamList } from './ProfileStack';

interface FormValues {
  nombre: string;
  generoBase: GeneroBase | null;
  juegaMixto: boolean;
  departamentoId: number | null;
  municipioId: number | null;
  nivelPreferido: NivelPreferido | '';
}

const VALORES_VACIOS: FormValues = {
  nombre: '',
  generoBase: null,
  juegaMixto: false,
  departamentoId: null,
  municipioId: null,
  nivelPreferido: '',
};

/** Pantalla "Mi perfil" (players). Reemplaza al placeholder de identity — el botón de logout se
 * incorpora acá en vez de duplicarse (tasks.md 6.1). Ubicación y género de juego (tasks.md 3.1-3.2
 * de integrate-registration-player-onboarding) reusan los mismos componentes que el registro. */
export function MyProfileScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<ProfileStackParamList, 'MyProfile'>>();
  const rol = useSessionStore((state) => state.sesion?.rol);
  const setBienvenidaPendiente = useSessionStore((state) => state.setBienvenidaPendiente);
  const perfilQuery = usePlayerMe();
  const actualizar = useUpdatePlayerMe();
  const subirFoto = usePlayerPhotoUpload();
  const logout = useLogout();
  const esAdmin = rol === 'ADMIN';
  const resumenJugadores = useAdminPlayersSummary(esAdmin);
  const resumenCanchas = useAdminCourtsSummary(esAdmin);

  const [errorFoto, setErrorFoto] = useState<string | null>(null);
  // D3/D4 de design.md: el valor inicial se captura una única vez al montar (inicializador
  // perezoso, no un efecto) — evita el round-trip de "leer en efecto → setState local" que
  // dispara un render en cascada evitable.
  const [bienvenidaVisible, setBienvenidaVisible] = useState(() => useSessionStore.getState().bienvenidaPendiente);

  const {
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isDirty },
  } = useForm<FormValues>({ defaultValues: VALORES_VACIOS });

  const generoBase = useWatch({ control, name: 'generoBase' });
  const juegaMixto = useWatch({ control, name: 'juegaMixto' });
  const departamentoId = useWatch({ control, name: 'departamentoId' });
  const municipioId = useWatch({ control, name: 'municipioId' });

  // Se re-sincroniza mientras el usuario no haya empezado a editar (`isDirty`), en vez de una sola
  // vez con un ref: tras un registro recién hecho, esta pantalla ya está montada (y ya ejecutó su
  // primer GET /players/me, todavía vacío) cuando el tercer paso del registro (PUT /players/me,
  // en RegistroScreen) recién está en curso — su éxito invalida ['players','me'] y trae los datos
  // reales *después* de este primer render. Con un flag "ya cargado" ese refetch se ignoraba y el
  // formulario quedaba pegado a los valores vacíos del primer GET para siempre.
  useEffect(() => {
    if (perfilQuery.data && !isDirty) {
      reset({
        nombre: perfilQuery.data.nombre ?? '',
        generoBase: perfilQuery.data.generoBase ?? null,
        juegaMixto: perfilQuery.data.juegaMixto ?? false,
        departamentoId: perfilQuery.data.departamentoId ?? null,
        municipioId: perfilQuery.data.municipioId ?? null,
        nivelPreferido: perfilQuery.data.nivelPreferido ?? '',
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [perfilQuery.data]);

  // La bienvenida solo aparece tras un registro recién completado (D3/D5 de design.md): el flag
  // del store ya se capturó arriba (inicializador perezoso) para decidir `bienvenidaVisible`; acá
  // solo se limpia el flag externo una única vez al montar, sin importar si el tercer paso del
  // registro (PUT /players/me) ya resolvió — el banner "completa tu perfil" ya cubre ese caso.
  useEffect(() => {
    setBienvenidaPendiente(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (perfilQuery.isLoading) {
    return <LoadingState testID="perfil-cargando" />;
  }

  const perfilCompletado = !!perfilQuery.data?.nombre;

  const onSubmit = handleSubmit(async (valores) => {
    try {
      await actualizar.mutateAsync({
        nombre: valores.nombre,
        generoBase: valores.generoBase,
        juegaMixto: valores.juegaMixto,
        departamentoId: valores.departamentoId,
        municipioId: valores.municipioId,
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
      <AppModal visible={bienvenidaVisible} onDismiss={() => setBienvenidaVisible(false)} testID="modal-bienvenida">
        <View style={styles.contenidoBienvenida}>
          <Text variant="headlineSmall" style={styles.tituloBienvenida}>
            ¡Bienvenido a Golify!
          </Text>
          <Text variant="bodyMedium" style={styles.mensajeBienvenida}>
            Tu cuenta ya está lista. Revisá tu perfil y completá los datos que quieras.
          </Text>
          <AppButton
            variant="primary"
            testID="modal-bienvenida-cerrar"
            onPress={() => setBienvenidaVisible(false)}
          >
            Entendido
          </AppButton>
        </View>
      </AppModal>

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
        <AppButton
          variant="outline"
          testID="perfil-cambiar-foto"
          onPress={elegirYSubirFoto}
          loading={subirFoto.isPending}
          disabled={!perfilCompletado || subirFoto.isPending}
          style={styles.botonFoto}
        >
          Cambiar foto
        </AppButton>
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
          <AppTextField
            testID="perfil-nombre"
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
          setValue('generoBase', valor.generoBase, { shouldDirty: true });
          setValue('juegaMixto', valor.juegaMixto, { shouldDirty: true });
        }}
      />

      <UbicacionSelect
        value={{ departamentoId, municipioId }}
        onChange={(valor: UbicacionValue) => {
          setValue('departamentoId', valor.departamentoId, { shouldDirty: true });
          setValue('municipioId', valor.municipioId, { shouldDirty: true });
        }}
      />

      {rol !== 'DUENO_CANCHA' ? (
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
      ) : null}

      {actualizar.isError ? (
        <Text variant="bodyMedium" style={styles.mensajeError}>
          No se pudo guardar el perfil. Revisá tu conexión e intentá de nuevo.
        </Text>
      ) : null}

      <AppButton
        variant="primary"
        testID="perfil-guardar"
        onPress={onSubmit}
        loading={actualizar.isPending}
        disabled={actualizar.isPending}
        style={styles.boton}
      >
        Guardar
      </AppButton>

      {rol !== 'DUENO_CANCHA' ? (
        <AppButton
          variant="outline"
          testID="perfil-mis-invitaciones"
          onPress={() => navigation.navigate('InvitationsInbox')}
          style={styles.boton}
        >
          Mis invitaciones
        </AppButton>
      ) : null}

      {rol !== 'DUENO_CANCHA' ? (
        <AppButton
          variant="outline"
          testID="perfil-mi-plan"
          onPress={() => navigation.navigate('MySubscription')}
          style={styles.boton}
        >
          Mi plan
        </AppButton>
      ) : null}

      <AppButton
        variant="outline"
        testID="perfil-cambiar-password"
        onPress={() => navigation.navigate('ChangePassword')}
        style={styles.boton}
      >
        Cambiar contraseña
      </AppButton>

      {rol === 'ADMIN' ? (
        <AppButton
          variant="outline"
          testID="perfil-admin-suscripciones"
          onPress={() => navigation.navigate('SubscriptionsAdmin')}
          style={styles.boton}
        >
          Administrar suscripciones
        </AppButton>
      ) : null}

      {rol === 'ADMIN' ? (
        <AppButton
          variant="outline"
          testID="perfil-admin-solicitudes-dueno"
          onPress={() => navigation.navigate('CourtOwnerApplicationsAdmin')}
          style={styles.boton}
        >
          Solicitudes de dueño de cancha
        </AppButton>
      ) : null}

      {rol === 'ADMIN' ? (
        <AppButton
          variant="outline"
          testID="perfil-admin-solicitudes-activacion"
          onPress={() => navigation.navigate('CourtActivationRequestsAdmin')}
          style={styles.boton}
        >
          Solicitudes de activación de cancha
        </AppButton>
      ) : null}

      {rol === 'ADMIN' ? (
        <AppButton
          variant="outline"
          testID="perfil-admin-buscar-canchas"
          onPress={() => navigation.navigate('CourtsAdminSearch')}
          style={styles.boton}
        >
          Buscar canchas
        </AppButton>
      ) : null}

      {esAdmin ? (
        <View style={styles.panelesAdmin} testID="perfil-admin-resumenes">
          <Text variant="titleMedium" style={styles.tituloAdmin}>
            Resumen de la plataforma
          </Text>

          <AppCard testID="perfil-admin-resumen-jugadores" style={styles.tarjetaResumen}>
            <AppCard.Title title="Jugadores" />
            {resumenJugadores.isLoading ? (
              <LoadingState testID="perfil-admin-resumen-jugadores-cargando" />
            ) : resumenJugadores.isError ? (
              <ErrorState onRetry={() => resumenJugadores.refetch()} />
            ) : (
              <View style={styles.contenidoResumen}>
                <Text variant="bodyMedium">Total: {resumenJugadores.data!.total}</Text>
                <Text variant="bodyMedium">Básicos: {resumenJugadores.data!.basicos}</Text>
                <Text variant="bodyMedium">Premium: {resumenJugadores.data!.premium}</Text>
              </View>
            )}
          </AppCard>

          <AppCard testID="perfil-admin-resumen-canchas" style={styles.tarjetaResumen}>
            <AppCard.Title title="Canchas" />
            {resumenCanchas.isLoading ? (
              <LoadingState testID="perfil-admin-resumen-canchas-cargando" />
            ) : resumenCanchas.isError ? (
              <ErrorState onRetry={() => resumenCanchas.refetch()} />
            ) : (
              <View style={styles.contenidoResumen}>
                <Text variant="bodyMedium">Total: {resumenCanchas.data!.total}</Text>
                <Text variant="bodyMedium">Activas: {resumenCanchas.data!.activas}</Text>
                <Text variant="bodyMedium">Inactivas: {resumenCanchas.data!.inactivas}</Text>
              </View>
            )}
          </AppCard>

          <AppButton
            variant="outline"
            testID="perfil-admin-listado-equipos"
            onPress={() => navigation.navigate('AdminTeams')}
            style={styles.boton}
          >
            Ver todos los equipos
          </AppButton>
          <AppButton
            variant="outline"
            testID="perfil-admin-listado-encuentros"
            onPress={() => navigation.navigate('AdminMatches')}
            style={styles.boton}
          >
            Ver todos los encuentros
          </AppButton>
          <AppButton
            variant="outline"
            testID="perfil-admin-listado-torneos"
            onPress={() => navigation.navigate('AdminTournaments')}
            style={styles.boton}
          >
            Ver todos los torneos
          </AppButton>
        </View>
      ) : null}

      <AppButton variant="ghost" onPress={() => logout.mutate()} loading={logout.isPending} style={styles.boton}>
        Cerrar sesión
      </AppButton>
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
  contenidoBienvenida: {
    padding: spacing.lg,
    gap: spacing.sm,
  },
  panelesAdmin: {
    marginTop: spacing.md,
  },
  tituloAdmin: {
    marginBottom: spacing.sm,
  },
  tarjetaResumen: {
    marginBottom: spacing.sm,
  },
  contenidoResumen: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
    gap: spacing.xs,
  },
  tituloBienvenida: {
    marginBottom: spacing.xs,
  },
  mensajeBienvenida: {
    marginBottom: spacing.md,
  },
});
