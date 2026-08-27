import { NavigationContainer } from '@react-navigation/native';

import { useSessionStore } from '../session/sessionStore';
import { renderWithProviders } from '../testUtils/renderWithProviders';
import { MainTabs } from './MainTabs';

jest.mock('../../courts/CourtsStack', () => ({
  CourtsStack: () => {
    // jest.mock() se hoistea por encima de los imports: el factory no puede referenciar imports
    // del módulo, así que necesita su propio require().
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { Text } = require('react-native');
    return <Text>Canchas Stack</Text>;
  },
}));
jest.mock('../../matches/MatchesStack', () => ({ MatchesStack: () => null }));
jest.mock('../../teams/TeamsStack', () => ({ TeamsStack: () => null }));
jest.mock('../../tournaments/TournamentsStack', () => ({ TournamentsStack: () => null }));
jest.mock('../../players/ProfileStack', () => ({
  ProfileStack: () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { Text } = require('react-native');
    return <Text>Perfil Stack</Text>;
  },
}));
jest.mock('../../notifications/hooks/useUnreadCount', () => ({
  useUnreadCount: () => ({ hayNoLeidas: false }),
}));

/** Cubre los escenarios de "bienvenida" de specs/identity/spec.md que dependen de la tab inicial
 * (design.md D3/D4 de integrate-registration-player-onboarding) — el resto del flujo de
 * bienvenida (mostrar/limpiar el modal) se cubre en MyProfileScreen.test.tsx. */
describe('MainTabs', () => {
  beforeEach(() => {
    useSessionStore.setState({ bienvenidaPendiente: false });
  });

  it('sin bienvenidaPendiente abre en la tab "Canchas" (sesión restaurada o login manual)', async () => {
    const { getByText } = await renderWithProviders(
      <NavigationContainer>
        <MainTabs />
      </NavigationContainer>,
    );
    expect(getByText('Canchas Stack')).toBeTruthy();
  });

  it('con bienvenidaPendiente=true abre en la tab "Perfil"', async () => {
    useSessionStore.setState({ bienvenidaPendiente: true });

    const { getByText } = await renderWithProviders(
      <NavigationContainer>
        <MainTabs />
      </NavigationContainer>,
    );
    expect(getByText('Perfil Stack')).toBeTruthy();
  });

  it('no limpia bienvenidaPendiente por sí sola — lo consume MyProfileScreen, no MainTabs', async () => {
    useSessionStore.setState({ bienvenidaPendiente: true });

    await renderWithProviders(
      <NavigationContainer>
        <MainTabs />
      </NavigationContainer>,
    );

    expect(useSessionStore.getState().bienvenidaPendiente).toBe(true);
  });
});
