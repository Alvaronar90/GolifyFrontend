import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { BookingCreateScreen } from '../bookings/BookingCreateScreen';
import { BookingDetailScreen } from '../bookings/BookingDetailScreen';
import { MyBookingsScreen } from '../bookings/MyBookingsScreen';
import { PaymentMethodsScreen } from '../bookings/PaymentMethodsScreen';
import { PaymentProofsScreen } from '../bookings/PaymentProofsScreen';
import { useAppHeaderOptions } from '../shared/navigation/headerOptions';
import { CourtAvailabilityScreen } from './CourtAvailabilityScreen';
import { CourtDetailScreen } from './CourtDetailScreen';
import { CourtFormScreen } from './CourtFormScreen';
import { CourtsHomeScreen } from './CourtsHomeScreen';

export type CourtsStackParamList = {
  CourtsHome: undefined;
  CourtDetail: { canchaId: string };
  CourtForm: { canchaId?: string };
  CourtAvailability: { canchaId: string };
  BookingCreate: { canchaId: string };
  BookingDetail: { reservaId: string };
  MyBookings: undefined;
  PaymentProofs: { canchaId: string };
  PaymentMethods: { canchaId: string };
};

const Stack = createNativeStackNavigator<CourtsStackParamList>();

/** Stack anidado dentro de la tab "Canchas" (D2 de design.md de add-courts-core) — el flujo de
 * reserva (bookings) nace desde CourtDetail/MyCourts y vive en el mismo stack en vez de una tab
 * propia (D5 de design.md de add-bookings-core). */
export function CourtsStack() {
  const headerOptions = useAppHeaderOptions();
  return (
    <Stack.Navigator screenOptions={{ ...headerOptions, headerShown: false }}>
      <Stack.Screen name="CourtsHome" component={CourtsHomeScreen} />
      <Stack.Screen name="CourtDetail" component={CourtDetailScreen} options={{ headerShown: true, title: 'Cancha' }} />
      <Stack.Screen name="CourtForm" component={CourtFormScreen} options={{ headerShown: true, title: 'Cancha' }} />
      <Stack.Screen
        name="CourtAvailability"
        component={CourtAvailabilityScreen}
        options={{ headerShown: true, title: 'Disponibilidad' }}
      />
      <Stack.Screen name="BookingCreate" component={BookingCreateScreen} options={{ headerShown: true, title: 'Reservar' }} />
      <Stack.Screen name="BookingDetail" component={BookingDetailScreen} options={{ headerShown: true, title: 'Reserva' }} />
      <Stack.Screen name="MyBookings" component={MyBookingsScreen} options={{ headerShown: true, title: 'Mis reservas' }} />
      <Stack.Screen name="PaymentProofs" component={PaymentProofsScreen} options={{ headerShown: true, title: 'Comprobantes' }} />
      <Stack.Screen name="PaymentMethods" component={PaymentMethodsScreen} options={{ headerShown: true, title: 'Medios de pago' }} />
    </Stack.Navigator>
  );
}
