import { Platform, type TextStyle } from 'react-native';

/**
 * Escala tipográfica única del Design System. `fontFamily` es `undefined` (fuente de
 * sistema) para no depender de una fuente custom todavía — cambiar la tipografía global
 * de toda la app es editar únicamente `fontFamily` en este archivo.
 */
export const fontFamily = Platform.select<string | undefined>({
  ios: undefined,
  android: undefined,
  default: undefined,
});

type TypographyToken = Pick<
  TextStyle,
  'fontFamily' | 'fontSize' | 'lineHeight' | 'fontWeight' | 'letterSpacing'
>;

export const typography: Record<
  'h1' | 'h2' | 'h3' | 'title' | 'subtitle' | 'body' | 'bodySmall' | 'caption' | 'label' | 'button',
  TypographyToken
> = {
  h1: { fontFamily, fontSize: 32, lineHeight: 40, fontWeight: '700' },
  h2: { fontFamily, fontSize: 28, lineHeight: 36, fontWeight: '700' },
  h3: { fontFamily, fontSize: 24, lineHeight: 32, fontWeight: '600' },
  title: { fontFamily, fontSize: 20, lineHeight: 28, fontWeight: '600' },
  subtitle: { fontFamily, fontSize: 16, lineHeight: 24, fontWeight: '600' },
  body: { fontFamily, fontSize: 16, lineHeight: 24, fontWeight: '400' },
  bodySmall: { fontFamily, fontSize: 14, lineHeight: 20, fontWeight: '400' },
  caption: { fontFamily, fontSize: 12, lineHeight: 16, fontWeight: '400' },
  label: { fontFamily, fontSize: 12, lineHeight: 16, fontWeight: '500', letterSpacing: 0.4 },
  button: { fontFamily, fontSize: 14, lineHeight: 20, fontWeight: '600', letterSpacing: 0.2 },
};
