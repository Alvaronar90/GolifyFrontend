import { isRunningInExpoGo } from 'expo';

/**
 * Best-effort (D2 de design.md): este repo todavía no tiene un proyecto EAS vinculado
 * (`app.json` no declara `extra.eas.projectId`), así que `getExpoPushTokenAsync` puede fallar hoy
 * — se atrapa cualquier excepción y se devuelve `null` en vez de propagarla, para que el login/la
 * hidratación de sesión nunca se bloqueen por esto.
 *
 * `expo-notifications` se importa de forma dinámica y nunca dentro de Expo Go: desde SDK 53, en
 * Android el solo hecho de importarlo lanza un error al cargar el módulo (efecto secundario
 * `DevicePushTokenAutoRegistration.fx` → `warnOfExpoGoPushUsage`), antes de que ningún try/catch
 * pueda atraparlo, y tumba la app al arrancar.
 */
export async function obtenerTokenDispositivo(): Promise<string | null> {
  if (isRunningInExpoGo()) {
    return null;
  }
  try {
    const Notifications = await import('expo-notifications');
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
