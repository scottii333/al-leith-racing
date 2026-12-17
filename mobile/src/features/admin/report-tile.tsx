import { View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { useTheme } from '@/hooks/use-theme';
import type { ReportTarget } from '@/lib/api/admin-reports-read';

type TileProps = { kind: ReportTarget['kind']; size: number };

/**
 * What a report is about, at a glance: an update's video tile, a comment's speech bubble, or the
 * person sign for an account. Accounts have no photo in the app yet (issue #199), and never letters.
 */
export function ReportTile({ kind, size }: TileProps) {
  if (kind === 'update') return <UpdateTile size={size} />;
  return (
    <TintTile size={size} icon={kind === 'comment' ? 'chat' : 'user'} round={kind !== 'comment'} />
  );
}

function UpdateTile({ size }: { size: number }) {
  const theme = useTheme();
  return (
    <View
      className="items-center justify-center rounded-md bg-primary"
      style={{ width: size, height: size }}
    >
      <Icon name="play" size={Math.round(size * 0.4)} color={theme['on-primary']} filled />
    </View>
  );
}

/** A cream square for a comment, a cream circle for a person. */
export function TintTile({
  size,
  icon,
  round,
}: {
  size: number;
  icon: 'chat' | 'user';
  round: boolean;
}) {
  const theme = useTheme();
  return (
    <View
      className={`items-center justify-center bg-tint ${round ? 'rounded-full' : 'rounded-md'}`}
      style={{ width: size, height: size }}
    >
      <Icon name={icon} size={Math.round(size * 0.45)} color={theme.foreground} />
    </View>
  );
}
