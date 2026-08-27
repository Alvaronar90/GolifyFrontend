import type { NativeStackNavigationOptions } from '@react-navigation/native-stack';
import { useTheme } from 'react-native-paper';

import { typography } from '../theme/theme';

/**
 * Estilo de header único para los stacks anidados dentro de cada tab (`CourtsStack`,
 * `MatchesStack`, `TeamsStack`, `TournamentsStack`, `ProfileStack`). Cada uno lo aplica en su
 * propio `screenOptions` junto a `headerShown: false` (comportamiento por defecto ya existente,
 * cada pantalla lo reactiva individualmente) — este hook solo aporta color/tipografía desde el
 * Design System, no cambia qué pantallas muestran header ni la estructura de rutas.
 */
export function useAppHeaderOptions(): NativeStackNavigationOptions {
  const theme = useTheme();

  return {
    headerStyle: { backgroundColor: theme.colors.surface },
    headerTintColor: theme.colors.primary,
    headerTitleStyle: {
      fontSize: typography.title.fontSize,
      fontWeight: typography.title.fontWeight,
    },
  };
}
