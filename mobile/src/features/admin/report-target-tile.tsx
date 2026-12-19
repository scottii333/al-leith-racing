import { View } from 'react-native';

import { Icon, type IconName } from '@/components/ui/icon';
import { size } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { ReportTarget } from '@/lib/api/admin-reports-read';

const ICONS: Record<ReportTarget['kind'], IconName> = {
  update: 'play',
  comment: 'chat',
  member: 'user',
};

/**
 * The tile on a report's page, as the canvas draws it: a navy square with a play sign for an
 * update, a cream square with a speech bubble for a comment, a cream circle with a person for an
 * account (accounts have no photo yet, issue #199, and never letters).
 */
export function TargetTile({ kind }: { kind: ReportTarget['kind'] }) {
  const theme = useTheme();
  const update = kind === 'update';
  return (
    <View
      className={`items-center justify-center ${update ? 'bg-primary' : 'bg-tint'} ${kind === 'member' ? 'rounded-full' : 'rounded-tile'}`}
      style={{ width: size.avatar, height: size.avatar }}
    >
      <Icon
        name={ICONS[kind]}
        size={Math.round(size.avatar * (update ? 0.5 : 0.45))}
        color={update ? theme['on-primary'] : theme.foreground}
      />
    </View>
  );
}
