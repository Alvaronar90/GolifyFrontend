import { fireEvent, screen } from '@testing-library/react-native';
import { Text } from 'react-native-paper';

import { renderWithProviders } from '../testUtils/renderWithProviders';
import { AppModal } from './AppModal';

describe('AppModal', () => {
  it('no muestra el contenido cuando visible=false', async () => {
    await renderWithProviders(
      <AppModal visible={false} onDismiss={() => {}}>
        <Text>Contenido del modal</Text>
      </AppModal>,
    );
    expect(screen.queryByText('Contenido del modal')).toBeNull();
  });

  it('muestra el contenido cuando visible=true', async () => {
    await renderWithProviders(
      <AppModal visible onDismiss={() => {}} testID="modal-de-prueba">
        <Text>Contenido del modal</Text>
      </AppModal>,
    );
    expect(screen.getByText('Contenido del modal')).toBeTruthy();
  });

  it('invoca onDismiss al cerrar', async () => {
    const onDismiss = jest.fn();
    await renderWithProviders(
      <AppModal visible onDismiss={onDismiss} testID="modal-de-prueba">
        <Text>Contenido del modal</Text>
      </AppModal>,
    );

    await fireEvent(screen.getByTestId('modal-de-prueba'), 'onDismiss');
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});
