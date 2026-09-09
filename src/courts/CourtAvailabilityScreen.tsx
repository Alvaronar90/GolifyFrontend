import { RouteProp, useRoute } from '@react-navigation/native';
import { ScrollView, StyleSheet } from 'react-native';

import { spacing } from '../shared/theme/theme';
import { CalendarioDisponibilidad } from './components/CalendarioDisponibilidad';
import { ConfiguracionBaseForm } from './components/ConfiguracionBaseForm';
import type { CourtsStackParamList } from './CourtsStack';

/** Pantalla de disponibilidad configurable de una cancha (cancha-disponibilidad-configurable) —
 * alcanzable desde MyCourtsScreen con el botón "Disponibilidad" (design.md Decisión #1: separada
 * del formulario de registro/edición, no existe `canchaId` todavía durante el registro). */
export function CourtAvailabilityScreen() {
  const { params } = useRoute<RouteProp<CourtsStackParamList, 'CourtAvailability'>>();
  const canchaId = params.canchaId;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <ConfiguracionBaseForm canchaId={canchaId} />
      <CalendarioDisponibilidad canchaId={canchaId} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.lg,
  },
});
