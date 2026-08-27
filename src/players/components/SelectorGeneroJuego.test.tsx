import { fireEvent } from '@testing-library/react-native';
import { useState } from 'react';

import { renderWithProviders } from '../../shared/testUtils/renderWithProviders';
import { SelectorGeneroJuego, type SelectorGeneroJuegoValue } from './SelectorGeneroJuego';

function ControladorDePrueba() {
  const [value, setValue] = useState<SelectorGeneroJuegoValue>({ generoBase: null, juegaMixto: false });
  return <SelectorGeneroJuego value={value} onChange={setValue} />;
}

describe('SelectorGeneroJuego', () => {
  it('marcar Femenino con Masculino ya marcado desmarca Masculino', async () => {
    const { getByTestId } = await renderWithProviders(<ControladorDePrueba />);

    await fireEvent.press(getByTestId('genero-masculino'));
    expect(getByTestId('genero-masculino').props.accessibilityState.checked).toBe(true);

    await fireEvent.press(getByTestId('genero-femenino'));

    expect(getByTestId('genero-masculino').props.accessibilityState.checked).toBe(false);
    expect(getByTestId('genero-femenino').props.accessibilityState.checked).toBe(true);
  });

  it('tocar el checkbox ya seleccionado lo deselecciona', async () => {
    const { getByTestId } = await renderWithProviders(<ControladorDePrueba />);

    await fireEvent.press(getByTestId('genero-masculino'));
    expect(getByTestId('genero-masculino').props.accessibilityState.checked).toBe(true);

    await fireEvent.press(getByTestId('genero-masculino'));
    expect(getByTestId('genero-masculino').props.accessibilityState.checked).toBe(false);
  });

  it('Mixto es independiente de la categoría base', async () => {
    const { getByTestId } = await renderWithProviders(<ControladorDePrueba />);

    await fireEvent.press(getByTestId('genero-masculino'));
    await fireEvent.press(getByTestId('genero-mixto'));

    expect(getByTestId('genero-masculino').props.accessibilityState.checked).toBe(true);
    expect(getByTestId('genero-mixto').props.accessibilityState.checked).toBe(true);

    await fireEvent.press(getByTestId('genero-mixto'));

    expect(getByTestId('genero-masculino').props.accessibilityState.checked).toBe(true);
    expect(getByTestId('genero-mixto').props.accessibilityState.checked).toBe(false);
  });
});
