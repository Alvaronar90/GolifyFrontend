import { type ViewStyle } from 'react-native';

/**
 * Niveles de sombra/elevación del Design System. Cada nivel define tanto `elevation`
 * (Android) como las props `shadow*` (iOS/web) para que un mismo token luzca consistente
 * en ambas plataformas.
 */
type ShadowToken = Pick<
  ViewStyle,
  'elevation' | 'shadowColor' | 'shadowOffset' | 'shadowOpacity' | 'shadowRadius'
>;

const shadowColor = '#000000';

export const shadows: Record<'none' | 'sm' | 'md' | 'lg', ShadowToken> = {
  none: {
    elevation: 0,
    shadowColor,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
  },
  sm: {
    elevation: 1,
    shadowColor,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
  },
  md: {
    elevation: 3,
    shadowColor,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
  },
  lg: {
    elevation: 6,
    shadowColor,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 12,
  },
};
