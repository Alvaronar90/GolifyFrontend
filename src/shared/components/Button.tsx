import type { ComponentProps } from 'react';
import { Button as PaperButton, useTheme } from 'react-native-paper';

export type AppButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';

type PaperButtonProps = ComponentProps<typeof PaperButton>;

export type AppButtonProps = Omit<PaperButtonProps, 'mode' | 'buttonColor' | 'textColor'> & {
  variant?: AppButtonVariant;
};

const VARIANT_TO_MODE: Record<AppButtonVariant, PaperButtonProps['mode']> = {
  primary: 'contained',
  secondary: 'contained-tonal',
  outline: 'outlined',
  ghost: 'text',
  danger: 'contained',
};

/**
 * Botón único del Design System: envuelve el `Button` de React Native Paper (mismo manejo
 * de accesibilidad, estados y loading que ya usa toda la app) y estandariza 5 variantes
 * visuales en vez de que cada pantalla elija `mode`/colores por su cuenta.
 */
export function AppButton({ variant = 'primary', style, ...rest }: AppButtonProps) {
  const theme = useTheme();
  const dangerColors =
    variant === 'danger'
      ? { buttonColor: theme.colors.error, textColor: theme.colors.onError }
      : undefined;

  return (
    <PaperButton mode={VARIANT_TO_MODE[variant]} style={style} {...dangerColors} {...rest} />
  );
}
