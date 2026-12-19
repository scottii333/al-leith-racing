import type { MenuAction } from '@expo/ui/community/menu';
import type { MaterialColors } from '@expo/ui/jetpack-compose';

import type { Palette } from '@/constants/theme';

/** An SF Symbol name, such as `pencil` or `trash`. */
export type MenuIcon = Extract<MenuAction['image'], string>;

/** One choice in a "…" menu; a destructive one shows in red. */
export type MoreAction = {
  /** Sent back to `onSelect` when the choice is tapped. */
  id: string;
  label: string;
  /** Shown on iPhone only: Android's menu would need image files for its icons. */
  icon?: MenuIcon;
  destructive?: boolean;
};

export type MoreMenuProps = {
  /** What a screen reader says for the "…" button, such as "More". */
  label: string;
  actions: readonly MoreAction[];
  onSelect: (id: string) => void;
  /** Shown above the choices on iPhone, such as the name of what they act on. Android has no title. */
  title?: string;
  /** True when the button sits on a photo, as on GlassPill. */
  onPhoto?: boolean;
  /** With `onPhoto`: a white circle with a dark icon, never glass, as on a horse's cover. */
  chip?: boolean;
  /** A small round button on a page's own row, instead of the glass one over a photo or the page's top. */
  plain?: boolean;
  /** For screen tests; it sits on the button, which every screen reader and test tool can see. */
  testID?: string;
};

/** Our choices in the shape of the iPhone's menu (`@expo/ui` MenuView). */
export function menuActions(actions: readonly MoreAction[]): MenuAction[] {
  return actions.map(({ id, label, icon, destructive }) => ({
    id,
    title: label,
    ...(icon ? { image: icon } : {}),
    ...(destructive ? { attributes: { destructive: true } } : {}),
  }));
}

type Hex = `#${string}`;

/**
 * Material roles that Android's menu reads, set to our card, text and error colours. Without them it
 * takes the wallpaper's colours (Material You) and turns lavender on a cream and navy app.
 */
export function menuColors(theme: Palette): Partial<MaterialColors> {
  const card = theme.surface as Hex;
  const text = theme.foreground as Hex;
  return {
    surface: card,
    surfaceContainerLowest: card,
    surfaceContainerLow: card,
    surfaceContainer: card,
    surfaceContainerHigh: card,
    surfaceContainerHighest: card,
    // A raised surface is tinted with this colour, so it must match the card too.
    surfaceTint: card,
    onSurface: text,
    onSurfaceVariant: text,
    error: theme.error as Hex,
  };
}
