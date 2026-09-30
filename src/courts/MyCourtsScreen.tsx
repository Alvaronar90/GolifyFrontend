import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { FlatList, StyleSheet, View } from 'react-native';
import { Chip, Divider, IconButton, Text, Tooltip, useTheme } from 'react-native-paper';

import { ApiError } from '../shared/api/httpClient';
import { AppButton } from '../shared/components/Button';
import { AppCard } from '../shared/components/Card';
import { ErrorState } from '../shared/components/ErrorState';
import { LoadingState } from '../shared/components/LoadingState';
import { spacing } from '../shared/theme/theme';
import { useActivationRequest } from './hooks/useActivationRequest';
import { useMyCourts } from './hooks/useMyCourts';
import { useOwnerApplication } from './hooks/useOwnerApplication';
import { useSubmitActivationRequest } from './hooks/useSubmitActivationRequest';
import { useSubmitOwnerApplication } from './hooks/useSubmitOwnerApplication';
import { useUpdateCourtStatus } from './hooks/useUpdateCourtStatus';
import type { Court } from './api/types';
import type { CourtsStackParamList } from './CourtsStack';

interface AccionIconoProps {
  icono: string;
  etiqueta: string;
  testID: string;
  onPress?: () => void;
  cargando?: boolean;
  deshabilitada?: boolean;
  tono?: 'neutro' | 'positivo' | 'peligro';
}

/** Acción de la card como ícono: el nombre se ve en un tooltip (hover en web, pulsación larga en
 * móvil) y siempre queda como `accessibilityLabel` — así las cinco acciones entran en una sola fila
 * en vez de desbordar la card con botones de texto. */
function AccionIcono({ icono, etiqueta, testID, onPress, cargando, deshabilitada, tono = 'neutro' }: AccionIconoProps) {
  const theme = useTheme();
  const colores = {
    neutro: { fondo: theme.colors.surfaceVariant, icono: theme.colors.onSurfaceVariant },
    positivo: { fondo: theme.colors.primaryContainer, icono: theme.colors.onPrimaryContainer },
    peligro: { fondo: theme.colors.errorContainer, icono: theme.colors.onErrorContainer },
  }[tono];

  return (
    <Tooltip title={etiqueta}>
      <IconButton
        testID={testID}
        icon={icono}
        mode="contained-tonal"
        size={20}
        containerColor={colores.fondo}
        iconColor={colores.icono}
        accessibilityLabel={etiqueta}
        onPress={onPress}
        loading={cargando}
        disabled={deshabilitada || cargando}
        style={styles.accion}
      />
    </Tooltip>
  );
}

interface AccionActivacionProps {
  canchaId: string;
}

/** Reemplaza el antiguo botón directo de "activar" (design.md de `cancha-activacion-aprobacion`,
 * decisión de activación por solicitud aprobada por ADMIN en vez de un toggle libre del dueño). */
function AccionActivacion({ canchaId }: AccionActivacionProps) {
  const solicitud = useActivationRequest(canchaId);
  const enviar = useSubmitActivationRequest(canchaId);

  if (solicitud.isLoading) {
    return null;
  }

  const errorNoEsSinSolicitud = solicitud.isError && !(solicitud.error instanceof ApiError && solicitud.error.status === 404);
  if (errorNoEsSinSolicitud) {
    return null;
  }

  const sinSolicitud = solicitud.isError;
  if (!sinSolicitud && solicitud.data?.estado === 'PENDIENTE') {
    return (
      <AccionIcono
        icono="clock-outline"
        etiqueta="Activación en revisión"
        testID={`cancha-mia-activacion-pendiente-${canchaId}`}
        deshabilitada
      />
    );
  }

  const esReenvio = !sinSolicitud && solicitud.data?.estado === 'RECHAZADO';

  return (
    <AccionIcono
      icono={esReenvio ? 'send-outline' : 'send-check-outline'}
      etiqueta={esReenvio ? 'Reenviar solicitud' : 'Solicitar activación'}
      testID={`cancha-mia-solicitar-activacion-${canchaId}`}
      onPress={() => enviar.mutate()}
      cargando={enviar.isPending}
      tono="positivo"
    />
  );
}

interface CourtListItemProps {
  court: Court;
  onEditar: () => void;
  onDisponibilidad: () => void;
  onMediosDePago: () => void;
  onComprobantes: () => void;
}

function CourtListItem({ court, onEditar, onDisponibilidad, onMediosDePago, onComprobantes }: CourtListItemProps) {
  const cambiarEstado = useUpdateCourtStatus(court.id);
  const theme = useTheme();
  const activa = court.estado === 'ACTIVA';

  return (
    <AppCard testID={`cancha-mia-${court.id}`} style={styles.tarjeta}>
      <AppCard.Title
        title={court.nombre}
        titleVariant="titleMedium"
        subtitle={court.direccion}
        right={() => (
          <Chip
            compact
            icon={activa ? 'check-circle' : 'pause-circle'}
            style={[
              styles.chipEstado,
              { backgroundColor: activa ? theme.colors.primaryContainer : theme.colors.surfaceVariant },
            ]}
            textStyle={{ color: activa ? theme.colors.onPrimaryContainer : theme.colors.onSurfaceVariant }}
          >
            {activa ? 'Activa' : 'Inactiva'}
          </Chip>
        )}
      />
      <Divider />
      <View style={styles.acciones}>
        <View style={styles.grupoAcciones}>
          <AccionIcono icono="pencil-outline" etiqueta="Editar" testID={`cancha-mia-editar-${court.id}`} onPress={onEditar} />
          <AccionIcono
            icono="calendar-clock"
            etiqueta="Disponibilidad"
            testID={`cancha-mia-disponibilidad-${court.id}`}
            onPress={onDisponibilidad}
          />
          <AccionIcono
            icono="credit-card-outline"
            etiqueta="Medios de pago"
            testID={`cancha-mia-medios-${court.id}`}
            onPress={onMediosDePago}
          />
          <AccionIcono
            icono="receipt-text-outline"
            etiqueta="Comprobantes"
            testID={`cancha-mia-comprobantes-${court.id}`}
            onPress={onComprobantes}
          />
        </View>
        {activa ? (
          <AccionIcono
            icono="power"
            etiqueta="Desactivar"
            testID={`cancha-mia-toggle-${court.id}`}
            onPress={() => cambiarEstado.mutate('INACTIVA')}
            cargando={cambiarEstado.isPending}
            tono="peligro"
          />
        ) : (
          <AccionActivacion canchaId={court.id} />
        )}
      </View>
    </AppCard>
  );
}

function PanelDeCanchas() {
  const navigation = useNavigation<NativeStackNavigationProp<CourtsStackParamList>>();
  const misCanchas = useMyCourts();

  if (misCanchas.isLoading) {
    return <LoadingState testID="mis-canchas-cargando" />;
  }

  if (misCanchas.isError) {
    return <ErrorState onRetry={() => misCanchas.refetch()} />;
  }

  const canchas = misCanchas.data?.items ?? [];

  if (canchas.length === 0) {
    return (
      <View style={styles.centro} testID="mis-canchas-vacio">
        <Text variant="bodyMedium" style={styles.mensaje}>
          Todavía no registraste ninguna cancha.
        </Text>
        <AppButton variant="primary" onPress={() => navigation.navigate('CourtForm', {})}>
          Registrar cancha
        </AppButton>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <AppButton
        variant="primary"
        testID="mis-canchas-registrar"
        onPress={() => navigation.navigate('CourtForm', {})}
        style={styles.botonRegistrar}
      >
        Registrar cancha
      </AppButton>
      <FlatList
        data={canchas}
        keyExtractor={(cancha) => cancha.id}
        renderItem={({ item }) => (
          <CourtListItem
            court={item}
            onEditar={() => navigation.navigate('CourtForm', { canchaId: item.id })}
            onDisponibilidad={() => navigation.navigate('CourtAvailability', { canchaId: item.id })}
            onMediosDePago={() => navigation.navigate('PaymentMethods', { canchaId: item.id })}
            onComprobantes={() => navigation.navigate('PaymentProofs', { canchaId: item.id })}
          />
        )}
      />
    </View>
  );
}

interface SolicitudEstadoProps {
  mensaje: string;
  testID: string;
  botonTexto?: string;
  onBoton?: () => void;
  botonCargando?: boolean;
}

function SolicitudEstado({ mensaje, testID, botonTexto, onBoton, botonCargando }: SolicitudEstadoProps) {
  return (
    <View style={styles.centro} testID={testID}>
      <Text variant="bodyMedium" style={styles.mensaje}>
        {mensaje}
      </Text>
      {botonTexto && onBoton ? (
        <AppButton variant="primary" testID={`${testID}-boton`} onPress={onBoton} loading={botonCargando} disabled={botonCargando}>
          {botonTexto}
        </AppButton>
      ) : null}
    </View>
  );
}

/** Panel del dueño — pantalla mostrada por CourtsHomeScreen cuando el rol es DUENO_CANCHA.
 * Bifurca por el estado de la solicitud de aprobación (D2 de design.md de
 * add-court-owner-approval) antes de mostrar el contenido de gestión de canchas. */
export function MyCourtsScreen() {
  const solicitud = useOwnerApplication();
  const enviarSolicitud = useSubmitOwnerApplication();

  if (solicitud.isLoading) {
    return <LoadingState testID="mis-canchas-cargando" />;
  }

  const errorNoEsSinSolicitud = solicitud.isError && !(solicitud.error instanceof ApiError && solicitud.error.status === 404);
  if (errorNoEsSinSolicitud) {
    return <ErrorState onRetry={() => solicitud.refetch()} />;
  }

  const sinSolicitud = solicitud.isError;
  if (sinSolicitud) {
    return (
      <SolicitudEstado
        testID="solicitud-dueno-ausente"
        mensaje="Para registrar canchas primero necesitás enviar una solicitud y esperar la aprobación de un administrador."
        botonTexto="Enviar solicitud"
        onBoton={() => enviarSolicitud.mutate()}
        botonCargando={enviarSolicitud.isPending}
      />
    );
  }

  if (solicitud.data?.estado === 'PENDIENTE') {
    return (
      <SolicitudEstado
        testID="solicitud-dueno-pendiente"
        mensaje="Tu solicitud está en revisión. Te avisaremos cuando un administrador la apruebe."
      />
    );
  }

  if (solicitud.data?.estado === 'RECHAZADO') {
    return (
      <SolicitudEstado
        testID="solicitud-dueno-rechazada"
        mensaje="Tu solicitud fue rechazada. Podés volver a enviarla para que un administrador la revise de nuevo."
        botonTexto="Reenviar solicitud"
        onBoton={() => enviarSolicitud.mutate()}
        botonCargando={enviarSolicitud.isPending}
      />
    );
  }

  return <PanelDeCanchas />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: spacing.lg,
  },
  centro: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  tarjeta: {
    marginBottom: spacing.sm,
  },
  chipEstado: {
    marginRight: spacing.md,
  },
  acciones: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  grupoAcciones: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  accion: {
    margin: spacing.xs,
  },
  botonRegistrar: {
    marginBottom: spacing.md,
  },
  mensaje: {
    marginBottom: spacing.md,
    textAlign: 'center',
  },
});
