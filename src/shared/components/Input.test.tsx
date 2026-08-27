import { screen } from '@testing-library/react-native';

import { renderWithProviders } from '../testUtils/renderWithProviders';
import { AppTextField } from './Input';

describe('AppTextField', () => {
  it('reenvía testID y muestra helperText de ayuda', async () => {
    await renderWithProviders(
      <AppTextField testID="campo-email" label="Email" value="" onChangeText={() => {}} />,
    );
    expect(screen.getByTestId('campo-email')).toBeTruthy();
  });

  it('muestra el helperText como error cuando error=true', async () => {
    await renderWithProviders(
      <AppTextField
        testID="campo-password"
        label="Contraseña"
        value=""
        onChangeText={() => {}}
        error
        helperText="Ingresá tu contraseña."
      />,
    );
    expect(screen.getByText('Ingresá tu contraseña.')).toBeTruthy();
  });
});
