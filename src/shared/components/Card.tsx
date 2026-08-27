import type { ComponentProps } from 'react';
import { StyleSheet } from 'react-native';
import { Card as PaperCard } from 'react-native-paper';

import { radius, shadows } from '../theme/theme';

export type AppCardProps = ComponentProps<typeof PaperCard>;

/**
 * Card única del Design System: mismo padding/radio/sombra en toda la app en vez de que
 * cada pantalla defina su propio `style` de card. Envuelve `Card` de Paper (incl.
 * `Card.Title`/`Card.Content`, ya reexportados desde el propio componente).
 */
export function AppCard({ style, ...rest }: AppCardProps) {
  return <PaperCard style={[styles.card, style]} {...rest} />;
}

AppCard.Title = PaperCard.Title;
AppCard.Content = PaperCard.Content;
AppCard.Actions = PaperCard.Actions;
AppCard.Cover = PaperCard.Cover;

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    ...shadows.sm,
  },
});
