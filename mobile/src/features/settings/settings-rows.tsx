import { Children, Fragment, type ReactNode } from 'react';
import { I18nManager, Pressable, Switch, Text, View } from 'react-native';

import { arrowForward } from '@/components/ui/arrow-icons';
import { CountBadge } from '@/components/ui/count-badge';
import { Icon, type IconName } from '@/components/ui/icon';
import { useTheme } from '@/hooks/use-theme';

type GroupProps = { title?: string; footnote?: string; children: ReactNode };

/** A rounded group of rows with a small title above and a note below, like the phone's Settings. */
export function SettingsGroup({ title, footnote, children }: GroupProps) {
  const rows = Children.toArray(children);
  return (
    <View className="gap-sm">
      {title ? (
        <Text
          accessibilityRole="header"
          className="px-xs text-eyebrow uppercase tracking-widest text-muted"
        >
          {title}
        </Text>
      ) : null}
      <View className="overflow-hidden rounded-card border border-hairline bg-surface">
        {rows.map((row, index) => (
          <Fragment key={index}>
            {index > 0 ? <View className="h-hair bg-hairline" /> : null}
            {row}
          </Fragment>
        ))}
      </View>
      {footnote ? <Text className="px-xs text-caption text-muted">{footnote}</Text> : null}
    </View>
  );
}

type RowProps = {
  label: string;
  icon?: IconName;
  sub?: string;
  value?: string;
  /** `link` opens a page in the app; `external` leaves the app (a website, WhatsApp). */
  kind?: 'link' | 'external' | 'action';
  danger?: boolean;
  /** Shows a tick, for a choice in a list such as Language. */
  selected?: boolean;
  /** A red number before the arrow, and the same number in words for screen readers. */
  badge?: { figures: string; spoken: string };
  onPress: () => void;
};

/** One row: an icon, the words, a value on the end, and an arrow (or a tick). */
export function SettingsRow({
  label,
  icon,
  sub,
  value,
  kind = 'link',
  danger = false,
  selected,
  badge,
  onPress,
}: RowProps) {
  const theme = useTheme();
  const color = danger ? theme.error : theme.foreground;
  return (
    <Pressable
      accessibilityRole={kind === 'external' ? 'link' : 'button'}
      // Read the words only, not the icons' names.
      accessibilityLabel={[label, sub, value, badge?.spoken].filter(Boolean).join(', ')}
      accessibilityState={selected === undefined ? undefined : { selected }}
      onPress={onPress}
      className="min-h-touch flex-row items-center gap-compact px-md py-compact active:opacity-70"
    >
      {icon ? <RowIcon icon={icon} color={color} /> : null}
      <View className="flex-1 gap-hair">
        <Text className={`text-body ${danger ? 'text-error' : 'text-foreground'}`}>{label}</Text>
        {sub ? <Text className="text-caption text-muted">{sub}</Text> : null}
      </View>
      <RowEnd value={value} kind={kind} selected={selected} badge={badge} />
    </Pressable>
  );
}

/** The end of a row: a red number or a value, then a tick (a choice) or an arrow (a page, or leaving the app). */
function RowEnd({
  value,
  kind,
  selected,
  badge,
}: Pick<RowProps, 'value' | 'kind' | 'selected' | 'badge'>) {
  const theme = useTheme();
  const arrow =
    kind === 'external'
      ? 'arrow-up-right'
      : kind === 'link' && selected === undefined
        ? arrowForward()
        : undefined;
  return (
    <>
      {badge ? <CountBadge figures={badge.figures} inline /> : null}
      {value ? <Text className="text-body text-muted">{value}</Text> : null}
      {selected ? <Icon name="check" size={16} color={theme.primary} /> : null}
      {arrow ? (
        <Icon
          name={arrow}
          size={14}
          color={theme.muted}
          mirrored={kind === 'external' && I18nManager.isRTL}
        />
      ) : null}
    </>
  );
}

type InfoRowProps = { label: string; icon: IconName; value: string };

/** A row that only shows a value: nothing to tap, so no arrow. */
export function SettingsInfoRow({ label, icon, value }: InfoRowProps) {
  const theme = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={`${label}, ${value}`}
      className="min-h-touch flex-row items-center gap-compact px-md py-compact"
    >
      <RowIcon icon={icon} color={theme.foreground} />
      <Text className="flex-1 text-body text-foreground">{label}</Text>
      <Text className="text-body text-muted">{value}</Text>
    </View>
  );
}

type SwitchRowProps = {
  label: string;
  icon: IconName;
  sub?: string;
  value: boolean;
  onChange: (on: boolean) => void;
};

/** A row with the phone's own on/off switch. */
export function SettingsSwitchRow({ label, icon, sub, value, onChange }: SwitchRowProps) {
  const theme = useTheme();
  return (
    <View className="min-h-touch flex-row items-center gap-compact px-md py-compact">
      <RowIcon icon={icon} color={theme.foreground} />
      <View className="flex-1 gap-hair">
        <Text className="text-body text-foreground">{label}</Text>
        {sub ? <Text className="text-caption text-muted">{sub}</Text> : null}
      </View>
      <Switch accessibilityLabel={label} value={value} onValueChange={onChange} />
    </View>
  );
}

function RowIcon({ icon, color }: { icon: IconName; color: string }) {
  return (
    <View className="h-xl w-xl items-center justify-center rounded-md bg-tint">
      <Icon name={icon} size={16} color={color} />
    </View>
  );
}
