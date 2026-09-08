import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { AdminMatchesScreen } from '../admin/AdminMatchesScreen';
import { AdminTeamsScreen } from '../admin/AdminTeamsScreen';
import { AdminTournamentsScreen } from '../admin/AdminTournamentsScreen';
import { CourtActivationRequestsAdminScreen } from '../courts/CourtActivationRequestsAdminScreen';
import { CourtOwnerApplicationsAdminScreen } from '../courts/CourtOwnerApplicationsAdminScreen';
import { CourtsAdminSearchScreen } from '../courts/CourtsAdminSearchScreen';
import { ChangePasswordScreen } from '../identity/ChangePasswordScreen';
import { InvitationsInboxScreen } from '../invitations/InvitationsInboxScreen';
import { NotificationsInboxScreen } from '../notifications/NotificationsInboxScreen';
import { useAppHeaderOptions } from '../shared/navigation/headerOptions';
import { MySubscriptionScreen } from '../subscriptions/MySubscriptionScreen';
import { SubscriptionsAdminScreen } from '../subscriptions/SubscriptionsAdminScreen';
import { MyProfileScreen } from './MyProfileScreen';
import { PlayerProfileScreen } from './PlayerProfileScreen';

export type ProfileStackParamList = {
  MyProfile: undefined;
  PlayerProfile: { usuarioId: string };
  InvitationsInbox: undefined;
  MySubscription: undefined;
  SubscriptionsAdmin: undefined;
  Notifications: undefined;
  ChangePassword: undefined;
  CourtOwnerApplicationsAdmin: undefined;
  CourtActivationRequestsAdmin: undefined;
  CourtsAdminSearch: undefined;
  AdminTeams: undefined;
  AdminMatches: undefined;
  AdminTournaments: undefined;
};

const Stack = createNativeStackNavigator<ProfileStackParamList>();

/** Stack anidado dentro de la tab "Perfil" — permite navegar a un perfil ajeno (PlayerProfile) sin
 * perder la barra de tabs. Módulos futuros (equipos, torneos) navegan acá con `usuarioId` una vez
 * tengan listados reales de jugadores. `Notifications` se navega en cross-tab desde el ícono de
 * campana del header de `MainTabs`, no solo desde dentro de este stack. */
export function ProfileStack() {
  const headerOptions = useAppHeaderOptions();
  return (
    <Stack.Navigator screenOptions={{ ...headerOptions, headerShown: false }}>
      <Stack.Screen name="MyProfile" component={MyProfileScreen} />
      <Stack.Screen name="PlayerProfile" component={PlayerProfileScreen} options={{ headerShown: true, title: 'Perfil' }} />
      <Stack.Screen name="InvitationsInbox" component={InvitationsInboxScreen} options={{ headerShown: true, title: 'Mis invitaciones' }} />
      <Stack.Screen name="MySubscription" component={MySubscriptionScreen} options={{ headerShown: true, title: 'Mi plan' }} />
      <Stack.Screen name="SubscriptionsAdmin" component={SubscriptionsAdminScreen} options={{ headerShown: true, title: 'Suscripciones' }} />
      <Stack.Screen name="Notifications" component={NotificationsInboxScreen} options={{ headerShown: true, title: 'Notificaciones' }} />
      <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} options={{ headerShown: true, title: 'Cambiar contraseña' }} />
      <Stack.Screen
        name="CourtOwnerApplicationsAdmin"
        component={CourtOwnerApplicationsAdminScreen}
        options={{ headerShown: true, title: 'Solicitudes de dueño' }}
      />
      <Stack.Screen
        name="CourtActivationRequestsAdmin"
        component={CourtActivationRequestsAdminScreen}
        options={{ headerShown: true, title: 'Solicitudes de activación' }}
      />
      <Stack.Screen
        name="CourtsAdminSearch"
        component={CourtsAdminSearchScreen}
        options={{ headerShown: true, title: 'Buscar canchas' }}
      />
      <Stack.Screen name="AdminTeams" component={AdminTeamsScreen} options={{ headerShown: true, title: 'Equipos' }} />
      <Stack.Screen name="AdminMatches" component={AdminMatchesScreen} options={{ headerShown: true, title: 'Encuentros' }} />
      <Stack.Screen
        name="AdminTournaments"
        component={AdminTournamentsScreen}
        options={{ headerShown: true, title: 'Torneos' }}
      />
    </Stack.Navigator>
  );
}
