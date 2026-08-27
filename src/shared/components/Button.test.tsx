import { fireEvent, screen } from '@testing-library/react-native';

import { renderWithProviders } from '../testUtils/renderWithProviders';
import { AppButton } from './Button';

describe('AppButton', () => {
  it('renderiza cada variante y reenvía testID/onPress', async () => {
    const onPress = jest.fn();
    await renderWithProviders(
      <AppButton variant="primary" testID="boton-primario" onPress={onPress}>
        Confirmar
      </AppButton>,
    );

    const boton = screen.getByTestId('boton-primario');
    await fireEvent.press(boton);

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Confirmar')).toBeTruthy();
  });

  it('respeta disabled y no dispara onPress', async () => {
    const onPress = jest.fn();
    await renderWithProviders(
      <AppButton variant="danger" testID="boton-peligro" disabled onPress={onPress}>
        Eliminar
      </AppButton>,
    );

    const boton = screen.getByTestId('boton-peligro');
    expect(boton.props.accessibilityState?.disabled).toBe(true);

    await fireEvent.press(boton);
    expect(onPress).not.toHaveBeenCalled();
  });

  it.each(['primary', 'secondary', 'outline', 'ghost', 'danger'] as const)(
    'renderiza la variante %s sin errores',
    async (variant) => {
      await renderWithProviders(
        <AppButton variant={variant} testID={`boton-${variant}`} onPress={() => {}}>
          Acción
        </AppButton>,
      );

      expect(screen.getByTestId(`boton-${variant}`)).toBeTruthy();
    },
  );
});
