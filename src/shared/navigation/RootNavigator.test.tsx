import * as SecureStore from 'expo-secure-store';
import { waitFor } from '@testing-library/react-native';

import { crearJwtDePrueba, renderWithProviders } from '../testUtils/renderWithProviders';
import { useSessionStore } from '../session/sessionStore';
import { RootNavigator } from './RootNavigator';

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));

function mockRespuesta(status: number, cuerpo: unknown) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => cuerpo,
  } as Response;
}

const TOKEN_VALIDO = crearJwtDePrueba({ sub: 'usuario-1', rol: 'JUGADOR_BASICO' });

function seedSesionGuardada() {
  (SecureStore.getItemAsync as jest.Mock).mockImplementation((clave: string) =>
    Promise.resolve(clave.includes('access') || clave.includes('refresh') ? TOKEN_VALIDO : null),
  );
}

describe('RootNavigator', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    (SecureStore.getItemAsync as jest.Mock).mockResolvedValue(null);
    useSessionStore.setState({ sesion: null, hidratada: false });
  });

  it('sin sesión guardada muestra el stack de auth sin llamar a /me', async () => {
    const fetchMock = jest.fn();
    globalThis.fetch = fetchMock;

    const { getAllByText } = await renderWithProviders(<RootNavigator />);

    await waitFor(() => {
      expect(getAllByText('Iniciar sesión').length).toBeGreaterThan(0);
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('con sesión guardada y /me exitoso muestra el shell principal', async () => {
    seedSesionGuardada();
    globalThis.fetch = jest
      .fn()
      .mockResolvedValue(mockRespuesta(200, { id: 'usuario-1', email: 'jugador@test.com', rol: 'JUGADOR_BASICO', estado: 'ACTIVA' }));

    const { getAllByText } = await renderWithProviders(<RootNavigator />);

    await waitFor(() => {
      expect(getAllByText('Canchas').length).toBeGreaterThan(0);
    });
  });

  it('con sesión guardada y error de red en /me muestra estado de error con reintento, sin cerrar sesión', async () => {
    seedSesionGuardada();
    globalThis.fetch = jest.fn().mockRejectedValue(new Error('network down'));

    const { getByText } = await renderWithProviders(<RootNavigator />);

    await waitFor(() => {
      expect(getByText('No se pudo conectar con el servidor.')).toBeTruthy();
      expect(getByText('Reintentar')).toBeTruthy();
    });
    expect(SecureStore.deleteItemAsync).not.toHaveBeenCalled();
  });

  it('con sesión guardada, /me con 401 y refresh también con 401, cae al stack de auth', async () => {
    seedSesionGuardada();
    globalThis.fetch = jest.fn().mockImplementation((url: string) => {
      if (typeof url === 'string' && url.includes('/auth/refresh')) {
        return Promise.resolve(mockRespuesta(401, { error: 'Refresh inválido' }));
      }
      return Promise.resolve(mockRespuesta(401, { error: 'No autenticado' }));
    });

    const { getAllByText } = await renderWithProviders(<RootNavigator />);

    await waitFor(() => {
      expect(getAllByText('Iniciar sesión').length).toBeGreaterThan(0);
    });
    expect(SecureStore.deleteItemAsync).toHaveBeenCalled();
  });
});
