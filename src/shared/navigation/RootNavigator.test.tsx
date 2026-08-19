import * as SecureStore from 'expo-secure-store';
import { fireEvent, waitFor } from '@testing-library/react-native';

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
    globalThis.fetch = jest.fn().mockImplementation((url: string) => {
      if (typeof url === 'string' && url.includes('/me')) {
        return Promise.resolve(mockRespuesta(200, { id: 'usuario-1', email: 'jugador@test.com', rol: 'JUGADOR_BASICO', estado: 'ACTIVA' }));
      }
      // Cualquier otro endpoint (ej. /notifications de la campana, /courts de la tab "Canchas",
      // ambos disparados al montar el shell principal): shape paginado vacío genérico.
      return Promise.resolve(mockRespuesta(200, { items: [], nextCursor: null }));
    });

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

  it('la campana de notificaciones muestra un indicador cuando hay no leídas y navega a la bandeja', async () => {
    seedSesionGuardada();
    globalThis.fetch = jest.fn().mockImplementation((url: string) => {
      if (typeof url === 'string' && url.includes('/notifications')) {
        return Promise.resolve(mockRespuesta(200, { items: [{ id: 'n1', usuarioId: 'usuario-1', tipo: 'ENCUENTRO_CANCELADO', mensaje: 'Cancelado', referenciaId: 'e1', leida: false, creadoEn: '2026-08-19T10:00:00Z' }], nextCursor: null }));
      }
      if (typeof url === 'string' && url.includes('/me')) {
        return Promise.resolve(mockRespuesta(200, { id: 'usuario-1', email: 'jugador@test.com', rol: 'JUGADOR_BASICO', estado: 'ACTIVA' }));
      }
      // Cualquier otro endpoint (ej. /courts de la tab "Canchas", que monta por defecto): shape
      // paginado vacío genérico, para no romper pantallas que no son objeto de este test.
      return Promise.resolve(mockRespuesta(200, { items: [], nextCursor: null }));
    });

    const { getByTestId, getByText } = await renderWithProviders(<RootNavigator />);

    await waitFor(() => {
      expect(getByTestId('campana-notificaciones-indicador')).toBeTruthy();
    });

    await fireEvent.press(getByTestId('campana-notificaciones-boton'));

    await waitFor(() => {
      expect(getByText('Cancelado')).toBeTruthy();
    });
  });

  it('la campana no muestra indicador sin notificaciones no leídas', async () => {
    seedSesionGuardada();
    globalThis.fetch = jest.fn().mockImplementation((url: string) => {
      if (typeof url === 'string' && url.includes('/notifications')) {
        return Promise.resolve(mockRespuesta(200, { items: [], nextCursor: null }));
      }
      if (typeof url === 'string' && url.includes('/me')) {
        return Promise.resolve(mockRespuesta(200, { id: 'usuario-1', email: 'jugador@test.com', rol: 'JUGADOR_BASICO', estado: 'ACTIVA' }));
      }
      return Promise.resolve(mockRespuesta(200, { items: [], nextCursor: null }));
    });

    const { getByTestId, queryByTestId } = await renderWithProviders(<RootNavigator />);

    await waitFor(() => {
      expect(getByTestId('campana-notificaciones')).toBeTruthy();
    });
    expect(queryByTestId('campana-notificaciones-indicador')).toBeNull();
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
