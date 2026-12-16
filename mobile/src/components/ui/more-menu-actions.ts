import type { MenuAction } from '@expo/ui/community/menu';

/** An SF Symbol name, such as `pencil` or `trash`. */
export type MenuIcon = Extract<MenuAction['image'], string>;

/** One choice in a "…" menu; a destructive one shows in red. */
export type MoreAction = {
  /** Sent back to `onSelect` when the choice is tapped. */
  id: string;
  label: string;
  /** Shown on iPhone only (see `menuActions`). */
  icon?: MenuIcon;
  destructive?: boolean;
};

/**
 * Our choices in the shape of `@expo/ui`'s MenuView. Android gets no icons, because they would need
 * image files of their own, and its red is our error colour so it matches the rest of the app.
 */
export function menuActions(
  actions: readonly MoreAction[],
  os: 'ios' | 'android',
  danger: string,
): MenuAction[] {
  return actions.map(({ id, label, icon, destructive }) => ({
    id,
    title: label,
    ...(os === 'ios' && icon ? { image: icon } : {}),
    ...(destructive ? { attributes: { destructive: true } } : {}),
    ...(os === 'android' && destructive ? { titleColor: danger } : {}),
  }));
}
