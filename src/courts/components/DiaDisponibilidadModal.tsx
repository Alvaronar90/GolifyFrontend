import { ScrollView, StyleSheet, View } from 'react-native';
import { Dialog, SegmentedButtons, Text } from 'react-native-paper';

import { AppModal } from '../../shared/components/AppModal';
import { ErrorState } from '../../shared/components/ErrorState';
import { LoadingState } from '../../shared/components/LoadingState';
import { spacing } from '../../shared/theme/theme';
import { useAvailabilityDayDetail } from '../hooks/useAvailabilityDayDetail';
import { useEditDayStatus } from '../hooks/useEditDayStatus';
import { useEditSlot } from '../hooks/useEditSlot';
import type { EstadoDia, EstadoFranja, FranjaDisponibilidad } from '../api/types';
import { etiqueta12h } from './horasDelDia';

const ETIQUETA_ESTADO_DIA: Record<EstadoDia, string> = {
  DISPONIBLE: 'Disponible',
  NO_DISPONIBLE: 'No disponible',
};

const ETIQUETA_ESTADO_FRANJA: Record<EstadoFranja, string> = {
  DISPONIBLE: 'Disponible',
  NO_DISPONIBLE: 'No disponible',
  OCUPADA: 'Ocupada',
};

interface FilaFranjaProps {
  franja: FranjaDisponibilidad;
  onCambiar: (estado: EstadoFranja) => void;
  cargando: boolean;
}

function FilaFranja({ franja, onCambiar, cargando }: FilaFranjaProps) {
  return (
    <View style={styles.filaFranja} testID={`disponibilidad-franja-${franja.horaInicio}`}>
      <Text variant="bodyMedium" style={styles.horaFranja}>
        {etiqueta12h(franja.horaInicio)}
      </Text>
      <SegmentedButtons
        value={franja.estado}
        onValueChange={(valor) => onCambiar(valor as EstadoFranja)}
        buttons={(['DISPONIBLE', 'NO_DISPONIBLE', 'OCUPADA'] as EstadoFranja[]).map((estado) => ({
          value: estado,
          label: ETIQUETA_ESTADO_FRANJA[estado],
          testID: `disponibilidad-franja-${franja.horaInicio}-${estado}`,
        }))}
        density="small"
        style={styles.segmentoFranja}
      />
      {cargando ? <Text variant="bodySmall">Guardando…</Text> : null}
    </View>
  );
}

export interface DiaDisponibilidadModalProps {
  canchaId: string;
  fecha: string | null;
  onDismiss: () => void;
}

/** Modal de detalle de un día (Secciones 7-9 del requisito): cambiar el estado del día completo, y
 * editar franjas individuales (incluida "Ocupada" manual, sin crear una reserva real). */
export function DiaDisponibilidadModal({ canchaId, fecha, onDismiss }: DiaDisponibilidadModalProps) {
  const detalle = useAvailabilityDayDetail(canchaId, fecha);
  const editarDia = useEditDayStatus(canchaId);
  const editarFranja = useEditSlot(canchaId);

  return (
    <AppModal visible={!!fecha} onDismiss={onDismiss} testID="disponibilidad-dia-modal">
      <Dialog.Title>{fecha ?? ''}</Dialog.Title>
      {detalle.isLoading ? (
        <Dialog.Content>
          <LoadingState testID="disponibilidad-dia-cargando" />
        </Dialog.Content>
      ) : detalle.isError ? (
        <Dialog.Content>
          <ErrorState onRetry={() => detalle.refetch()} />
        </Dialog.Content>
      ) : detalle.data ? (
        <>
          <Dialog.Content>
            <Text variant="bodyMedium" style={styles.etiquetaEstado}>
              Estado del día
            </Text>
            <View testID="disponibilidad-dia-estado">
              <SegmentedButtons
                value={detalle.data.estadoDia}
                onValueChange={(valor) => fecha && editarDia.mutate({ fecha, estadoDia: valor as EstadoDia })}
                buttons={(['DISPONIBLE', 'NO_DISPONIBLE'] as EstadoDia[]).map((estado) => ({
                  value: estado,
                  label: ETIQUETA_ESTADO_DIA[estado],
                }))}
                style={styles.selectorEstadoDia}
              />
            </View>
            <Text variant="bodyMedium" style={styles.etiquetaEstado}>
              Franjas horarias
            </Text>
            {detalle.data.franjas.length === 0 ? (
              <Text variant="bodySmall">Este día todavía no tiene franjas configuradas.</Text>
            ) : null}
          </Dialog.Content>
          {detalle.data.franjas.length > 0 ? (
            <Dialog.ScrollArea style={styles.areaScroll}>
              <ScrollView>
                {detalle.data.franjas.map((franja) => (
                  <FilaFranja
                    key={franja.horaInicio}
                    franja={franja}
                    cargando={editarFranja.isPending && editarFranja.variables?.horaInicio === franja.horaInicio}
                    onCambiar={(estado) => fecha && editarFranja.mutate({ fecha, horaInicio: franja.horaInicio, estado })}
                  />
                ))}
              </ScrollView>
            </Dialog.ScrollArea>
          ) : null}
        </>
      ) : null}
      <Dialog.Actions>
        <Text variant="labelLarge" testID="disponibilidad-dia-cerrar" onPress={onDismiss}>
          Cerrar
        </Text>
      </Dialog.Actions>
    </AppModal>
  );
}

const styles = StyleSheet.create({
  areaScroll: {
    maxHeight: 320,
    paddingHorizontal: spacing.lg,
  },
  etiquetaEstado: {
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  selectorEstadoDia: {
    marginBottom: spacing.sm,
  },
  filaFranja: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
    gap: spacing.sm,
  },
  horaFranja: {
    width: 72,
  },
  segmentoFranja: {
    flex: 1,
  },
});
