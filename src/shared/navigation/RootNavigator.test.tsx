import { render, screen, waitFor } from '@testing-library/react-native';
import { PaperProvider } from 'react-native-paper';

import { RootNavigator } from './RootNavigator';

describe('RootNavigator', () => {
  it('muestra el stack de auth cuando no hay sesión hidratada', async () => {
    render(
      <PaperProvider>
        <RootNavigator />
      </PaperProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('Iniciar sesión')).toBeTruthy();
    });
  });
});
