import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { ScrollView, StyleSheet, View } from 'react-native';
import { HelperText, RadioButton, Text } from 'react-native-paper';

import { AvisoReservaInformal } from '../bookings/components/AvisoReservaInformal';
import { enviarInvitacion } from '../invitations/api/invitationsApi';
import { UbicacionSelect } from '../locations/components/UbicacionSelect';
import type { JugadorResumen } from '../players/api/playersApi';
import { BuscadorJugadores } from '../players/components/BuscadorJugadores';
import { useUbicacionFormulario } from '../players/hooks/useUbicacionFormulario';
import { ApiError } from '../shared/api/httpClient';
import { AppButton } from '../shared/components/Button';
import { CampoFecha } from '../shared/components/CampoFecha';
import { AppTextField } from '../shared/components/Input';
import { LoadingState } from '../shared/components/LoadingState';
import { AppSelect, type OpcionSelect } from '../shared/components/Select';
import { spacing } from '../shared/theme/theme';
import { useAvailableCourts } from './hooks/useAvailableCourts';
import { useCreateMatch } from './hooks/useCreateMatch';
import type { Genero, Nivel, RangoEdad, TipoInvitacion } from './api/types';
import type { MatchesStackParamList } from './MatchesStack';
import { OPCIONES_RANGO_EDAD } from './rangosEdad';

const OPCIONES_NIVEL: OpcionSelect<Nivel>[] = [
  { value: 'ENTRENAMIENTO', label: 'Entrenamiento' },
  { value: 'RECREATIVO', label: 'Recreativo' },
  { value: 'COMPETITIVO', label: 'Competitivo' },
];

const OPCIONES_GENERO: OpcionSelect<Genero>[] = [
  { value: 'MASCULINO', label: 'Masculino' },
  { value: 'FEMENINO', label: 'Femenino' },
  { value: 'MIXTO', label: 'Mixto' },
];

const OPCIONES_TIPO_INVITACION: OpcionSelect<TipoInvitacion>[] = [
  { value: 'ABIERTA', label: 'Abierta' },
  { value: 'CERRADA', label: 'Cerrada' },
];

const AYUDA_TIPO_INVITACION: Record<TipoInvitacion, string> = {
  ABIERTA:
    'Se avisa a los jugadores de la ubicación, edad y género del encuentro, que pueden unirse desde el detalle hasta llenar el cupo.',
  CERRADA: 'Solo participan los jugadores que invites. Pueden aceptar o rechazar desde el detalle del encuentro.',
};

interface FormValues {
  titulo: string;
  descripcion: string;
  nivel: Nivel;
  cupoMaximo: string;
  rangoEdad: RangoEdad;
  edadMinima: string;
  edadMaxima: string;
  genero: Genero;
  tipoInvitacion: TipoInvitacion;
}

/**
 * Creación de encuentro (encuentro-creacion-completa). Sin \`reservaId\`: ubicación (preseleccionada
 * con el perfil), fecha, horario y una cancha disponible de esa ubicación en esa franja — el backend
 * la reserva en modalidad informal a nombre del organizador. Con \`reservaId\` (desde una reserva
 * propia) hereda cancha, horario y ubicación, y esos campos no se piden. Un encuentro cerrado envía
 * las invitaciones a los jugadores elegidos apenas se crea.
 */
export function MatchCreateScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<MatchesStackParamList, 'MatchCreate'>>();
  const { params } = useRoute<RouteProp<MatchesStackParamList, 'MatchCreate'>>();
  const reservaId = params.reservaId;

  const [fecha, setFecha] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d;
  });
  const [horaInicio, setHoraInicio] = useState(() => {
    const d = new Date();
    d.setHours(18, 0, 0, 0);
    return d;
  });
  const [horaFin, setHoraFin] = useState(() => {
    const d = new Date();
    d.setHours(19, 0, 0, 0);
    return d;
  });
  const [canchaId, setCanchaId] = useState<string | null>(null);
  const [invitados, setInvitados] = useState<JugadorResumen[]>([]);
  const [errorFormulario, setErrorFormulario] = useState<string | null>(null);
  const [enviandoInvitaciones, setEnviandoInvitaciones] = useState(false);

  const ubicacion = useUbicacionFormulario(undefined, false);
  const inicio = combinarFechaYHora(fecha, horaInicio);
  const fin = combinarFechaYHora(fecha, horaFin);
  const canchas = useAvailableCourts(reservaId ? null : ubicacion.ubicacion.municipioId, inicio, fin);
  // La cancha elegida solo cuenta si sigue disponible para la ubicación/franja actual.
  const canchaElegida = (canchas.data ?? []).find((cancha) => cancha.id === canchaId) ?? null;

  const crear = useCreateMatch();

  const {
    control,
    handleSubmit,

    formState: { errors },
  } = useForm<FormValues>({
    defaultValues: {
      titulo: '',
      descripcion: '',
      nivel: 'ENTRENAMIENTO',
      cupoMaximo: '10',
      rangoEdad: 'LIBRE',
      edadMinima: '',
      edadMaxima: '',
      genero: 'MIXTO',
      tipoInvitacion: 'ABIERTA',
    },
  });
  const rangoEdadElegido = useWatch({ control, name: 'rangoEdad' });
  const tipoInvitacionElegido = useWatch({ control, name: 'tipoInvitacion' });

  const onSubmit = handleSubmit(async (valores) => {
    setErrorFormulario(null);
    const cupo = Number(valores.cupoMaximo);
    if (!Number.isInteger(cupo) || cupo < 2) {
      return;
    }
    if (!reservaId) {
      if (ubicacion.ubicacion.departamentoId == null || ubicacion.ubicacion.municipioId == null) {
        setErrorFormulario('Elegí el departamento y el municipio del encuentro.');
        return;
      }
      if (fin.getTime() <= inicio.getTime()) {
        setErrorFormulario('La hora de fin debe ser posterior a la de inicio.');
        return;
      }
      if (!canchaElegida) {
        setErrorFormulario('Elegí una cancha disponible.');
        return;
      }
    }

    const personalizado = valores.rangoEdad === 'PERSONALIZADO';
    const comunes = {
      titulo: valores.titulo,
      descripcion: valores.descripcion || undefined,
      nivel: valores.nivel,
      cupoMaximo: cupo,
      rangoEdad: valores.rangoEdad,
      edadMinima: personalizado ? Number(valores.edadMinima) : undefined,
      edadMaxima: personalizado ? Number(valores.edadMaxima) : undefined,
      genero: valores.genero,
      tipoInvitacion: valores.tipoInvitacion,
    };
    const datos = reservaId
      ? { ...comunes, reservaId }
      : {
          ...comunes,
          canchaId: canchaElegida!.id,
          inicio: inicio.toISOString(),
          fin: fin.toISOString(),
          departamentoId: ubicacion.ubicacion.departamentoId!,
          municipioId: ubicacion.ubicacion.municipioId!,
        };

    let encuentroId: string;
    try {
      encuentroId = (await crear.mutateAsync(datos)).id;
    } catch {
      // El error ya queda reflejado en crear.error, mostrado más abajo.
      return;
    }

    if (valores.tipoInvitacion === 'CERRADA' && invitados.length > 0) {
      setEnviandoInvitaciones(true);
      // Cada invitación es independiente: una que falle (ej. cuenta inactiva) no frena a las demás;
      // el organizador ve el estado de cada una en "Convocar jugadores".
      await Promise.allSettled(
        invitados.map((jugador) =>
          enviarInvitacion({ tipoObjetivo: 'ENCUENTRO', objetivoId: encuentroId, receptorId: jugador.usuarioId }),
        ),
      );
      setEnviandoInvitaciones(false);
    }
    navigation.replace('MyMatches');
  });

  const cupoValido = (valor: string) => {
    const numero = Number(valor);
    return Number.isInteger(numero) && numero >= 2;
  };

  const guardando = crear.isPending || enviandoInvitaciones;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {reservaId ? (
        <Text variant="bodyMedium" style={styles.campo} testID="encuentro-hereda-reserva">
          Este encuentro va a heredar la cancha, el horario y la ubicación de tu reserva.
        </Text>
      ) : null}

      <Controller
        control={control}
        name="titulo"
        rules={{ required: true }}
        render={({ field }) => (
          <AppTextField
            testID="encuentro-titulo"
            label="Título"
            value={field.value}
            onChangeText={field.onChange}
            error={!!errors.titulo}
            helperText={errors.titulo ? 'El título es obligatorio.' : undefined}
          />
        )}
      />

      <Controller
        control={control}
        name="descripcion"
        render={({ field }) => (
          <AppTextField
            testID="encuentro-descripcion"
            label="Descripción (opcional)"
            value={field.value}
            onChangeText={field.onChange}
            multiline
          />
        )}
      />

      <Controller
        control={control}
        name="nivel"
        render={({ field }) => (
          <AppSelect
            testID="encuentro-nivel"
            label="Nivel"
            value={field.value}
            onValueChange={field.onChange}
            options={OPCIONES_NIVEL}
          />
        )}
      />

      <Controller
        control={control}
        name="cupoMaximo"
        rules={{ required: true, validate: cupoValido }}
        render={({ field }) => (
          <AppTextField
            testID="encuentro-cupo"
            label="Cupo máximo"
            value={field.value}
            onChangeText={field.onChange}
            keyboardType="number-pad"
            error={!!errors.cupoMaximo}
            helperText={errors.cupoMaximo ? 'El cupo máximo debe ser un número entero de al menos 2.' : undefined}
          />
        )}
      />

      {!reservaId ? (
        <>
          <Text variant="titleMedium" style={styles.seccion}>
            Ubicación
          </Text>
          <UbicacionSelect
            value={ubicacion.ubicacion}
            onChange={(valor) => {
              ubicacion.setUbicacion(valor);
              setCanchaId(null);
            }}
          />
        </>
      ) : null}

      <Controller
        control={control}
        name="rangoEdad"
        render={({ field }) => (
          <AppSelect
            testID="encuentro-rango-edad"
            label="Rango de edad"
            value={field.value}
            onValueChange={field.onChange}
            options={OPCIONES_RANGO_EDAD}
          />
        )}
      />

      {rangoEdadElegido === 'PERSONALIZADO' ? (
        <View style={styles.fila}>
          <Controller
            control={control}
            name="edadMinima"
            rules={{
              validate: (valor, formValues) => {
                if (formValues.rangoEdad !== 'PERSONALIZADO') {
                  return true;
                }
                const min = Number(valor);
                const max = Number(formValues.edadMaxima);
                return (
                  (valor !== '' && Number.isInteger(min) && min >= 0 && (!Number.isInteger(max) || min < max)) ||
                  'Edad mínima inválida'
                );
              },
            }}
            render={({ field }) => (
              <AppTextField
                testID="encuentro-edad-minima"
                label="Desde (años)"
                value={field.value}
                onChangeText={field.onChange}
                keyboardType="number-pad"
                error={!!errors.edadMinima}
                style={styles.campoFila}
              />
            )}
          />
          <Controller
            control={control}
            name="edadMaxima"
            rules={{
              validate: (valor, formValues) => {
                if (formValues.rangoEdad !== 'PERSONALIZADO') {
                  return true;
                }
                const max = Number(valor);
                const min = Number(formValues.edadMinima);
                return (
                  (valor !== '' && Number.isInteger(max) && max >= 0 && (!Number.isInteger(min) || min < max)) ||
                  'Edad máxima inválida'
                );
              },
            }}
            render={({ field }) => (
              <AppTextField
                testID="encuentro-edad-maxima"
                label="Hasta (años)"
                value={field.value}
                onChangeText={field.onChange}
                keyboardType="number-pad"
                error={!!errors.edadMaxima}
                style={styles.campoFila}
              />
            )}
          />
        </View>
      ) : null}
      {errors.edadMinima || errors.edadMaxima ? (
        <HelperText type="error" visible testID="encuentro-edad-error">
          Indicá las edades desde y hasta; la primera debe ser menor que la segunda.
        </HelperText>
      ) : null}

      <Controller
        control={control}
        name="genero"
        render={({ field }) => (
          <AppSelect
            testID="encuentro-genero"
            label="Género"
            value={field.value}
            onValueChange={field.onChange}
            options={OPCIONES_GENERO}
          />
        )}
      />

      <Controller
        control={control}
        name="tipoInvitacion"
        render={({ field }) => (
          <AppSelect
            testID="encuentro-tipo-invitacion"
            label="Tipo de invitación"
            value={field.value}
            onValueChange={field.onChange}
            options={OPCIONES_TIPO_INVITACION}
          />
        )}
      />
      <HelperText type="info" visible style={styles.ayuda}>
        {AYUDA_TIPO_INVITACION[tipoInvitacionElegido]}
      </HelperText>

      {tipoInvitacionElegido === 'CERRADA' ? (
        <View style={styles.campo} testID="encuentro-invitados">
          <Text variant="titleMedium" style={styles.seccion}>
            Jugadores a invitar
          </Text>
          <BuscadorJugadores testID="encuentro-invitados-buscar" seleccionados={invitados} onCambiar={setInvitados} />
        </View>
      ) : null}

      {!reservaId ? (
        <>
          <Text variant="titleMedium" style={styles.seccion}>
            Fecha y horario
          </Text>
          <CampoFecha
            testID="encuentro-fecha"
            modo="date"
            valor={fecha}
            onCambiar={setFecha}
            etiquetaVacia="Seleccionar fecha"
            minimumDate={new Date()}
            style={styles.campo}
          />
          <View style={styles.fila}>
            <CampoFecha
              testID="encuentro-hora-inicio"
              modo="time"
              valor={horaInicio}
              onCambiar={setHoraInicio}
              etiquetaVacia="Desde"
              prefijo="Desde"
            />
            <CampoFecha
              testID="encuentro-hora-fin"
              modo="time"
              valor={horaFin}
              onCambiar={setHoraFin}
              etiquetaVacia="Hasta"
              prefijo="Hasta"
            />
          </View>

          <Text variant="titleMedium" style={styles.seccion}>
            Cancha
          </Text>
          <SeleccionCancha
            municipioElegido={ubicacion.ubicacion.municipioId != null}
            franjaValida={fin.getTime() > inicio.getTime()}
            cargando={canchas.isLoading}
            error={canchas.isError}
            onReintentar={() => canchas.refetch()}
            canchas={canchas.data ?? []}
            canchaId={canchaElegida?.id ?? null}
            onElegir={setCanchaId}
          />
          {canchaElegida ? (
            <AvisoReservaInformal
              testID="encuentro-aviso-reserva-informal"
              mensaje="La cancha quedará reservada de forma informal a tu nombre: otra persona puede desplazarla con una reserva protegida hasta que hagas el pago formal desde el detalle del encuentro."
            />
          ) : null}
        </>
      ) : null}

      {errorFormulario ? (
        <HelperText type="error" visible testID="encuentro-error-formulario">
          {errorFormulario}
        </HelperText>
      ) : null}

      {crear.isError ? (
        <Text variant="bodyMedium" style={styles.mensajeError} testID="encuentro-error">
          {mensajeError(crear.error)}
        </Text>
      ) : null}

      <AppButton
        variant="primary"
        testID="encuentro-guardar"
        onPress={onSubmit}
        loading={guardando}
        disabled={guardando}
        style={styles.boton}
      >
        Crear encuentro
      </AppButton>
    </ScrollView>
  );
}

interface SeleccionCanchaProps {
  municipioElegido: boolean;
  franjaValida: boolean;
  cargando: boolean;
  error: boolean;
  onReintentar: () => void;
  canchas: { id: string; nombre: string; direccion: string }[];
  canchaId: string | null;
  onElegir: (id: string) => void;
}

/** Lista de canchas reservables en la ubicación y franja elegidas (\`GET /courts/available\`). */
function SeleccionCancha({
  municipioElegido,
  franjaValida,
  cargando,
  error,
  onReintentar,
  canchas,
  canchaId,
  onElegir,
}: SeleccionCanchaProps) {
  if (!municipioElegido) {
    return (
      <HelperText type="info" visible>
        Elegí la ubicación para ver las canchas disponibles.
      </HelperText>
    );
  }
  if (!franjaValida) {
    return (
      <HelperText type="info" visible>
        La hora de fin debe ser posterior a la de inicio.
      </HelperText>
    );
  }
  if (cargando) {
    return <LoadingState testID="encuentro-canchas-cargando" />;
  }
  if (error) {
    return (
      <View testID="encuentro-canchas-error">
        <HelperText type="error" visible>
          No se pudieron cargar las canchas disponibles.
        </HelperText>
        <AppButton variant="ghost" onPress={onReintentar}>
          Reintentar
        </AppButton>
      </View>
    );
  }
  if (canchas.length === 0) {
    return (
      <HelperText type="info" visible testID="encuentro-canchas-vacio">
        No hay canchas disponibles en esa ubicación para esa fecha y horario. Probá con otro horario.
      </HelperText>
    );
  }
  return (
    <RadioButton.Group value={canchaId ?? ''} onValueChange={onElegir}>
      {canchas.map((cancha) => (
        <RadioButton.Item
          key={cancha.id}
          testID={`encuentro-cancha-${cancha.id}`}
          value={cancha.id}
          label={`${cancha.nombre}\n${cancha.direccion}`}
          labelStyle={styles.etiquetaCancha}
        />
      ))}
    </RadioButton.Group>
  );
}

function combinarFechaYHora(fecha: Date, hora: Date): Date {
  const combinado = new Date(fecha);
  combinado.setHours(hora.getHours(), hora.getMinutes(), 0, 0);
  return combinado;
}

function mensajeError(error: unknown): string {
  if (error instanceof ApiError && error.status === 409) {
    return 'La cancha ya no está disponible en ese horario, o la reserva ya tiene un encuentro. Elegí otra opción.';
  }
  if (error instanceof ApiError && error.status === 403) {
    return 'No tenés permiso para crear este encuentro.';
  }
  if (error instanceof ApiError && error.status === 400) {
    return 'Revisá los datos ingresados.';
  }
  return 'No se pudo crear el encuentro. Revisá tu conexión e intentá de nuevo.';
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.lg,
    gap: spacing.xs,
  },
  campo: {
    marginBottom: spacing.sm,
  },
  seccion: {
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  ayuda: {
    marginTop: -spacing.sm,
    marginBottom: spacing.sm,
  },
  fila: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  campoFila: {
    flex: 1,
  },
  etiquetaCancha: {
    flexShrink: 1,
  },
  mensajeError: {
    marginBottom: spacing.sm,
  },
  boton: {
    marginTop: spacing.sm,
  },
});
