import { Children, Fragment, type ReactNode } from 'react';
import { I18nManager, Platform, Pressable, Switch, Text, View } from 'react-native';

import { Eyebrow } from '@/components/ui/eyebrow';
import { arrowForward } from '@/components/ui/arrow-icons';
import { CountBadge } from '@/components/ui/count-badge';
import { Icon, type IconName } from '@/components/ui/icon';
import { Skeleton, SkeletonBlock } from '@/components/ui/skeleton';
import type { Palette } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { rowAccess } from './row-access';

type GroupProps = { title?: string; footnote?: string; children: ReactNode };

/** A rounded group of rows with a small title above and a note below, like the phone's Settings. */
export function SettingsGroup({ title, footnote, children }: GroupProps) {
  const rows = Children.toArray(children);
  return (
    <View className="gap-xs">
      {title ? (
        <Eyebrow accessibilityRole="header" className="px-xs text-eyebrow text-muted">
          {title}
        </Eyebrow>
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
  /** A shimmering shape where the value will be, while it loads from our server (decision 0064). */
  valueShape?: boolean;
  /** `link` opens a page in the app; `external` leaves the app (a website, WhatsApp). */
  kind?: 'link' | 'external' | 'action';
  danger?: boolean;
  /** Shows a tick, for a choice in a list such as Language. */
  selected?: boolean;
  /** One answer out of a few, in the compact 48 high row (the Report sheet's reasons). */
  choice?: boolean;
  /** The taller 64 row of the Language and Contact pages. */
  tall?: boolean;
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
  valueShape,
  kind = 'link',
  danger = false,
  selected,
  choice = false,
  tall = false,
  badge,
  onPress,
}: RowProps) {
  const theme = useTheme();
  const color = danger ? theme.error : theme.foreground;
  const access = rowAccess({ kind, choice, selected });
  return (
    <Pressable
      accessibilityRole={access.role}
      // Read the words only, not the icons' names.
      accessibilityLabel={[label, sub, value, badge?.spoken].filter(Boolean).join(', ')}
      accessibilityState={access.state}
      onPress={onPress}
      className={`${rowHeight(choice, tall)} flex-row items-center gap-compact px-md py-xs active:opacity-70`}
    >
      {icon ? <RowIcon icon={icon} color={color} /> : null}
      <View className="flex-1 gap-hair">
        <Text className={`text-body ${danger ? 'text-error' : 'text-foreground'}`}>{label}</Text>
        {sub ? <Text className="text-caption text-muted">{sub}</Text> : null}
      </View>
      <RowEnd value={value} shape={valueShape} kind={kind} selected={selected} badge={badge} />
    </Pressable>
  );
}

/** Whole class names, so the styling tool can find them. */
function rowHeight(choice: boolean, tall: boolean): string {
  if (choice) return 'min-h-control';
  return tall ? 'min-h-row-tall' : 'min-h-row';
}

/** The end of a row: a red number or a value, then a tick (a choice) or an arrow (a page, or leaving the app). */
function RowEnd({
  value,
  shape,
  kind,
  selected,
  badge,
}: Pick<RowProps, 'value' | 'kind' | 'selected' | 'badge'> & { shape?: boolean }) {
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
      {shape ? <ValueShape /> : null}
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

function ValueShape() {
  return (
    <Skeleton>
      <View className="h-md w-xl">
        <SkeletonBlock className="h-full w-full rounded-full" />
      </View>
    </Skeleton>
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
      className="min-h-row flex-row items-center gap-compact px-md py-xs"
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
    <View className="min-h-row flex-row items-center gap-compact px-md py-xs">
      <RowIcon icon={icon} color={theme.foreground} />
      <View className="flex-1 gap-hair">
        <Text className="text-body text-foreground">{label}</Text>
        {sub ? <Text className="text-caption text-muted">{sub}</Text> : null}
      </View>
      {/* React Native pins the iPhone's switch to the top of its row unless told otherwise. */}
      <Switch
        className="self-center"
        accessibilityLabel={label}
        value={value}
        onValueChange={onChange}
        {...androidSwitchColors(value, theme)}
      />
    </View>
  );
}

/** Android paints its switch teal unless told otherwise; iPhone keeps its own green. */
function androidSwitchColors(on: boolean, theme: Palette) {
  if (Platform.OS !== 'android') return undefined;
  return {
    thumbColor: on ? theme.primary : theme.surface,
    trackColor: { true: theme['field-edge'], false: theme['locked-edge'] },
  };
}

function RowIcon({ icon, color }: { icon: IconName; color: string }) {
  return (
    <View className="h-xl w-xl items-center justify-center rounded-icon bg-tint">
      <Icon name={icon} size={16} color={color} />
    </View>
  );
}
