import { fireEvent, screen } from '@testing-library/react-native';

import { renderWithProviders } from '../testUtils/renderWithProviders';
import { EmptyState } from './EmptyState';
import { ErrorState } from './ErrorState';
import { LoadingState } from './LoadingState';

describe('LoadingState', () => {
  it('renderiza el indicador de carga con testID', async () => {
    await renderWithProviders(<LoadingState testID="pantalla-cargando" />);
    expect(screen.getByTestId('pantalla-cargando')).toBeTruthy();
  });
});

describe('EmptyState', () => {
  it('renderiza el mensaje contextual con testID', async () => {
    await renderWithProviders(<EmptyState testID="pantalla-vacio" message="Todavía no hay datos." />);
    expect(screen.getByTestId('pantalla-vacio')).toBeTruthy();
    expect(screen.getByText('Todavía no hay datos.')).toBeTruthy();
  });
});

describe('ErrorState', () => {
  it('invoca onRetry al presionar Reintentar', async () => {
    const onRetry = jest.fn();
    await renderWithProviders(
      <ErrorState testID="pantalla-error" retryTestID="pantalla-reintentar" onRetry={onRetry} />,
    );

    expect(screen.getByText('No se pudo conectar con el servidor.')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('pantalla-reintentar'));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('acepta un mensaje personalizado', async () => {
    await renderWithProviders(<ErrorState message="Error custom" onRetry={() => {}} />);
    expect(screen.getByText('Error custom')).toBeTruthy();
  });
});
