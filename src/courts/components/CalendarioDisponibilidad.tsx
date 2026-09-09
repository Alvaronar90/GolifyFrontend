import { useState } from 'react';
import { Pressable, StyleSheet, useColorScheme, View } from 'react-native';
import { SegmentedButtons, Text } from 'react-native-paper';

import { darkColors, lightColors } from '../../shared/theme/colors';
import { ErrorState } from '../../shared/components/ErrorState';
import { LoadingState } from '../../shared/components/LoadingState';
import { spacing } from '../../shared/theme/theme';
import { useAvailabilityCalendar } from '../hooks/useAvailabilityCalendar';
import type { DiaDisponibilidad } from '../api/types';
import { DiaDisponibilidadModal } from './DiaDisponibilidadModal';

const MESES_ABREVIADOS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

interface Celda {
  dia: number;
  fecha: string;
}

/** Grilla de 7 columnas alineada por día de la semana (lunes primero) — sin librería externa
 * (design.md Decisión #3). */
function celdasDelMes(anio: number, mes: number): (Celda | null)[] {
  const diasEnMes = new Date(anio, mes, 0).getDate();
  const diaSemanaDelUno = new Date(anio, mes - 1, 1).getDay();
  const offset = diaSemanaDelUno === 0 ? 6 : diaSemanaDelUno - 1;
  const celdas: (Celda | null)[] = new Array(offset).fill(null);
  for (let dia = 1; dia <= diasEnMes; dia++) {
    const fecha = `${anio}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
    celdas.push({ dia, fecha });
  }
  return celdas;
}

export interface CalendarioDisponibilidadProps {
  canchaId: string;
}

export function CalendarioDisponibilidad({ canchaId }: CalendarioDisponibilidadProps) {
  const anioActual = new Date().getFullYear();
  const [anio, setAnio] = useState(anioActual);
  const [mes, setMes] = useState(new Date().getMonth() + 1);
  const [fechaSeleccionada, setFechaSeleccionada] = useState<string | null>(null);
  const calendario = useAvailabilityCalendar(canchaId, anio, mes);
  const esquemaOscuro = useColorScheme() === 'dark';
  const colores = esquemaOscuro ? darkColors : lightColors;

  const porFecha = new Map<string, DiaDisponibilidad>((calendario.data?.items ?? []).map((item) => [item.fecha, item]));

  return (
    <View testID="disponibilidad-calendario">
      <Text variant="titleMedium" style={styles.titulo}>
        Calendario
      </Text>

      <SegmentedButtons
        value={String(anio)}
        onValueChange={(valor) => setAnio(Number(valor))}
        buttons={[anioActual, anioActual + 1, anioActual + 2].map((a) => ({ value: String(a), label: String(a) }))}
        style={styles.filtro}
      />
      <SegmentedButtons
        value={String(mes)}
        onValueChange={(valor) => setMes(Number(valor))}
        buttons={MESES_ABREVIADOS.map((etiqueta, indice) => ({ value: String(indice + 1), label: etiqueta }))}
        style={styles.filtro}
        density="small"
      />

      {calendario.isLoading ? (
        <LoadingState testID="disponibilidad-calendario-cargando" />
      ) : calendario.isError ? (
        <ErrorState onRetry={() => calendario.refetch()} />
      ) : (
        <View style={styles.grilla}>
          {celdasDelMes(anio, mes).map((celda, indice) =>
            celda ? (
              <Pressable
                key={celda.fecha}
                testID={`disponibilidad-dia-${celda.fecha}`}
                onPress={() => setFechaSeleccionada(celda.fecha)}
                style={[
                  styles.celda,
                  {
                    backgroundColor:
                      porFecha.get(celda.fecha)?.estadoDia === 'NO_DISPONIBLE' ? colores.warning : colores.success,
                  },
                ]}
              >
                <Text variant="bodySmall">{celda.dia}</Text>
              </Pressable>
            ) : (
              <View key={`vacio-${indice}`} style={styles.celda} />
            ),
          )}
        </View>
      )}

      <DiaDisponibilidadModal
        canchaId={canchaId}
        fecha={fechaSeleccionada}
        onDismiss={() => setFechaSeleccionada(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  titulo: {
    marginBottom: spacing.sm,
  },
  filtro: {
    marginBottom: spacing.sm,
  },
  grilla: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  celda: {
    width: `${100 / 7}%`,
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 4,
    marginBottom: 2,
  },
});
