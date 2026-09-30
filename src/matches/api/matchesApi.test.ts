import { apiFetch } from '../../shared/api/httpClient';
import { obtenerEncuentro, obtenerMisEncuentros } from './matchesApi';

jest.mock('../../shared/api/httpClient', () => ({
  ...jest.requireActual('../../shared/api/httpClient'),
  apiFetch: jest.fn(),
}));

const apiFetchMock = apiFetch as jest.Mock;

/** El backend anida el encuentro en `match` (`{ match, participantes, cancha }` y `{ match, miRol }`);
 * la capa de API lo aplana para las pantallas. */
describe('matchesApi', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('obtenerEncuentro aplana match, participantes y cancha', async () => {
    apiFetchMock.mockResolvedValue({
      match: { id: 'e1', titulo: 'Partido' },
      participantes: [{ usuarioId: 'u1' }],
      cancha: { id: 'c1', nombre: 'Central', direccion: 'Calle 1' },
    });

    const detalle = await obtenerEncuentro('e1');

    expect(apiFetchMock).toHaveBeenCalledWith('/matches/e1');
    expect(detalle).toEqual({
      id: 'e1',
      titulo: 'Partido',
      participantes: [{ usuarioId: 'u1' }],
      cancha: { id: 'c1', nombre: 'Central', direccion: 'Calle 1' },
    });
  });

  it('obtenerMisEncuentros aplana cada ítem con su rol', async () => {
    apiFetchMock.mockResolvedValue({ items: [{ match: { id: 'e1', titulo: 'Partido' }, miRol: 'ORGANIZADOR' }] });

    const mios = await obtenerMisEncuentros();

    expect(mios).toEqual({ items: [{ id: 'e1', titulo: 'Partido', miRol: 'ORGANIZADOR' }] });
  });
});
