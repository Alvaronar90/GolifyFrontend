import * as Notifications from 'expo-notifications';

/**
 * Best-effort (D2 de design.md): este repo todavía no tiene un proyecto EAS vinculado
 * (`app.json` no declara `extra.eas.projectId`), así que `getExpoPushTokenAsync` puede fallar hoy
 * — se atrapa cualquier excepción y se devuelve `null` en vez de propagarla, para que el login/la
 * hidratación de sesión nunca se bloqueen por esto.
 */
export async function obtenerTokenDispositivo(): Promise<string | null> {
  try {
    const permisoActual = await Notifications.getPermissionsAsync();
    let concedido = permisoActual.granted;
    if (!concedido) {
      const solicitado = await Notifications.requestPermissionsAsync();
      concedido = solicitado.granted;
    }
    if (!concedido) {
      return null;
    }
    const { data } = await Notifications.getExpoPushTokenAsync();
    return data;
  } catch {
    return null;
  }
}
