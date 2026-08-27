import { fireEvent, screen } from '@testing-library/react-native';

import { renderWithProviders } from '../testUtils/renderWithProviders';
import { AppCard } from './Card';

describe('AppCard', () => {
  it('renderiza título/subtítulo y reenvía testID/onPress', async () => {
    const onPress = jest.fn();
    await renderWithProviders(
      <AppCard testID="cancha-item-1" onPress={onPress}>
        <AppCard.Title title="Cancha Norte" subtitle="Av. Siempre Viva 123" />
      </AppCard>,
    );

    expect(screen.getByText('Cancha Norte')).toBeTruthy();
    expect(screen.getByText('Av. Siempre Viva 123')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('cancha-item-1'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
