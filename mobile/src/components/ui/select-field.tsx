import { MenuView } from '@expo/ui/community/menu';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import {
  fieldBoxClass,
  fieldBoxStyle,
  fieldLabelLook,
  type FieldTone,
} from '@/components/ui/field-box';
import { Icon, type IconName } from '@/components/ui/icon';
import type { MenuIcon } from '@/components/ui/more-menu-actions';
import { useTheme } from '@/hooks/use-theme';

export type SelectOption = {
  id: string;
  label: string;
  /** The phone's own symbol beside the word in the iPhone menu. */
  symbol?: MenuIcon;
};

type SelectFieldProps = {
  label: string;
  /** `form` (a dark label, as on every form) or `plain` (the muted label of New update). Default `plain`. */
  tone?: FieldTone;
  /** Said after the label in a lighter colour, such as "(optional)". */
  note?: string;
  placeholder: string;
  options: readonly SelectOption[];
  /** The chosen option's id, or nothing yet. */
  value?: string;
  onChange: (id: string | undefined) => void;
  /** Our own drawing beside the chosen word. */
  icon?: IconName;
  /** Words for the first menu row that clears the choice ("No horse"); left out when it cannot be cleared. */
  noneLabel?: string;
  /** Words for the x that clears the choice, which then shows instead of the arrows. */
  clearLabel?: string;
  testID?: string;
};

const NONE = '__none__';

/**
 * One choice from a longer list, in the phone's own menu (SwiftUI on iPhone, through `@expo/ui`),
 * inside our field box (decision 0070). Use chips instead when there are only a few choices.
 */
export function SelectField(props: SelectFieldProps) {
  const { label, tone = 'plain', note, options, value, onChange, noneLabel, clearLabel } = props;
  const look = fieldLabelLook(tone);
  // Only Android's menu says when it is open; the iPhone's gives no signal, so no ring there.
  const [open, setOpen] = useState(false);
  const chosen = options.find((option) => option.id === value);
  const actions = [
    ...(noneLabel ? [{ id: NONE, title: noneLabel }] : []),
    ...options.map(({ id, label: title, symbol }) => ({
      id,
      title,
      ...(symbol ? { image: symbol } : {}),
      state: id === value ? ('on' as const) : ('off' as const),
    })),
  ];

  return (
    <View className={look.gap}>
      <Text className={`text-label ${look.text}`}>
        {label}
        {note ? <Text className="font-normal text-muted"> {note}</Text> : null}
      </Text>
      <View>
        <MenuView
          actions={actions}
          onOpenMenu={() => setOpen(true)}
          onCloseMenu={() => setOpen(false)}
          onPressAction={({ nativeEvent }) =>
            onChange(nativeEvent.event === NONE ? undefined : nativeEvent.event)
          }
        >
          <SelectBox
            {...props}
            chosen={chosen?.label}
            showCaret={!(chosen && clearLabel)}
            open={open}
          />
        </MenuView>
        {chosen && clearLabel ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={clearLabel}
            onPress={() => onChange(undefined)}
            className="absolute end-0 top-0 h-full min-w-touch items-center justify-center active:opacity-70"
          >
            <ClearMark />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

type SelectBoxProps = SelectFieldProps & {
  chosen: string | undefined;
  showCaret: boolean;
  open: boolean;
};

/** The box itself: the chosen word with its drawing, or the placeholder, and the arrows. */
function SelectBox(props: SelectBoxProps) {
  const { label, placeholder, icon, chosen, showCaret, open, testID } = props;
  const theme = useTheme();
  const box = { focused: open };
  return (
    <View
      accessible
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${chosen ?? placeholder}`}
      testID={testID}
      className={`flex-row items-center gap-sm ${fieldBoxClass(box)}`}
      style={fieldBoxStyle(box, theme)}
    >
      {chosen && icon ? <Icon name={icon} size={20} color={theme.foreground} /> : null}
      <Text
        numberOfLines={1}
        className={`flex-1 text-body ${chosen ? 'text-foreground' : 'text-muted'}`}
      >
        {chosen ?? placeholder}
      </Text>
      {showCaret ? <Icon name="caret-up-down" size={16} color={theme.foreground} /> : null}
    </View>
  );
}

function ClearMark() {
  const theme = useTheme();
  return <Icon name="close" size={16} color={theme.muted} />;
}
