import { SymbolView } from 'expo-symbols';
import { Children, Fragment, type ReactNode } from 'react';
import { Pressable, Switch, Text, View } from 'react-native';

import { arrowForward, type IconName } from '@/components/ui/arrow-icons';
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
  onPress,
}: RowProps) {
  const theme = useTheme();
  const color = danger ? theme.error : theme.foreground;
  return (
    <Pressable
      accessibilityRole={kind === 'external' ? 'link' : 'button'}
      // Read the words only, not the icons' names.
      accessibilityLabel={[label, sub, value].filter(Boolean).join(', ')}
      accessibilityState={selected === undefined ? undefined : { selected }}
      onPress={onPress}
      className="min-h-touch flex-row items-center gap-compact px-md py-compact active:opacity-70"
    >
      {icon ? <RowIcon icon={icon} color={color} /> : null}
      <View className="flex-1 gap-hair">
        <Text className={`text-body ${danger ? 'text-error' : 'text-foreground'}`}>{label}</Text>
        {sub ? <Text className="text-caption text-muted">{sub}</Text> : null}
      </View>
      <RowEnd value={value} kind={kind} selected={selected} />
    </Pressable>
  );
}

/** The end of a row: a value, then a tick (a choice) or an arrow (a page, or leaving the app). */
function RowEnd({ value, kind, selected }: Pick<RowProps, 'value' | 'kind' | 'selected'>) {
  const theme = useTheme();
  const arrow =
    kind === 'external'
      ? ({ ios: 'arrow.up.right', android: 'open_in_new' } as const)
      : kind === 'link' && selected === undefined
        ? arrowForward()
        : undefined;
  return (
    <>
      {value ? <Text className="text-body text-muted">{value}</Text> : null}
      {selected ? (
        <SymbolView
          name={{ ios: 'checkmark', android: 'check' }}
          size={16}
          weight="bold"
          tintColor={theme.primary}
        />
      ) : null}
      {arrow ? (
        <SymbolView name={arrow} size={14} weight="semibold" tintColor={theme.muted} />
      ) : null}
    </>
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
      <SymbolView name={icon} size={16} weight="medium" tintColor={color} />
    </View>
  );
}
