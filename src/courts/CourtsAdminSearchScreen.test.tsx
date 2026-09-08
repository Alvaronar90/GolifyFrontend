import { fireEvent, waitFor } from '@testing-library/react-native';

import { renderWithProviders } from '../shared/testUtils/renderWithProviders';
import * as courtsApi from './api/courtsApi';
import { CourtsAdminSearchScreen } from './CourtsAdminSearchScreen';

jest.mock('./api/courtsApi');

const buscarCanchasPorNombreMock = courtsApi.buscarCanchasPorNombre as jest.Mock;
const cambiarEstadoCanchaMock = courtsApi.cambiarEstadoCancha as jest.Mock;

const CANCHA_INACTIVA = {
  id: 'c1',
  nombre: 'Cancha Central',
  descripcion: null,
  direccion: 'Calle 1',
  departamentoId: 81,
  departamentoNombre: 'Nariño',
  municipioId: 2874,
  municipioNombre: 'Pasto',
  estado: 'INACTIVA',
  horarioAtencion: [],
  creadoEn: '2026-01-01T00:00:00Z',
  duenoUsuarioId: 'u1',
  duenoNombre: 'Ana',
  duenoFotoUrl: null,
};

describe('CourtsAdminSearchScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('sin texto de búsqueda no consulta el backend', async () => {
    const { getByTestId } = await renderWithProviders(<CourtsAdminSearchScreen />);

    await waitFor(() => expect(getByTestId('canchas-admin-sin-busqueda')).toBeTruthy());
    expect(buscarCanchasPorNombreMock).not.toHaveBeenCalled();
  });

  it('busca canchas por nombre y muestra canchas de cualquier estado', async () => {
    buscarCanchasPorNombreMock.mockResolvedValue({ items: [CANCHA_INACTIVA], nextCursor: null });

    const { getByTestId, getByText } = await renderWithProviders(<CourtsAdminSearchScreen />);

    await fireEvent.changeText(getByTestId('canchas-admin-nombre'), 'Central');

    await waitFor(() => {
      expect(buscarCanchasPorNombreMock).toHaveBeenCalledWith({ nombre: 'Central' });
      expect(getByText('Cancha Central')).toBeTruthy();
      expect(getByText('Inactiva')).toBeTruthy();
    });
  });

  it('activar una cancha inactiva desde el panel llama al PATCH directo', async () => {
    buscarCanchasPorNombreMock.mockResolvedValue({ items: [CANCHA_INACTIVA], nextCursor: null });
    cambiarEstadoCanchaMock.mockResolvedValue({ ...CANCHA_INACTIVA, estado: 'ACTIVA' });

    const { getByTestId } = await renderWithProviders(<CourtsAdminSearchScreen />);
    await fireEvent.changeText(getByTestId('canchas-admin-nombre'), 'Central');
    await waitFor(() => expect(getByTestId('cancha-admin-toggle-c1')).toBeTruthy());

    await fireEvent.press(getByTestId('cancha-admin-toggle-c1'));

    await waitFor(() => expect(cambiarEstadoCanchaMock).toHaveBeenCalledWith('c1', 'ACTIVA'));
  });

  it('sin resultados muestra un estado vacío', async () => {
    buscarCanchasPorNombreMock.mockResolvedValue({ items: [], nextCursor: null });

    const { getByTestId } = await renderWithProviders(<CourtsAdminSearchScreen />);
    await fireEvent.changeText(getByTestId('canchas-admin-nombre'), 'Inexistente');

    await waitFor(() => expect(getByTestId('canchas-admin-vacio')).toBeTruthy());
  });
});
