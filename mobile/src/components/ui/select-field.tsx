import { Pressable, Text, View } from 'react-native';

import { DropdownCard, type DropdownRow } from '@/components/ui/dropdown-card';
import { selectedRow } from '@/components/ui/dropdown-layout';
import {
  fieldBoxClass,
  fieldBoxStyle,
  fieldLabelLook,
  type FieldTone,
} from '@/components/ui/field-box';
import { Icon, type IconName } from '@/components/ui/icon';
import { usePopupAnchor } from '@/components/ui/use-popup-anchor';
import { useTheme } from '@/hooks/use-theme';

export type SelectOption = {
  id: string;
  label: string;
  /** Our own drawing beside the word in the card; with drawings the card shows two choices to a line. */
  icon?: IconName;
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
  /** Words for the first row that clears the choice ("No horse"); left out when it cannot be cleared. */
  noneLabel?: string;
  /** Words for the x that clears the choice, which then shows instead of the arrows. */
  clearLabel?: string;
  /** `down` is the single arrow the admin's Filter sheet draws; the default is up and down. */
  caret?: 'up-down' | 'down';
  /** For a box under a section title that already names it; the label then stays only for screen readers. */
  hideLabel?: boolean;
  /** Faded and not tappable. */
  disabled?: boolean;
  testID?: string;
};

/**
 * One choice from a list, in our own card that opens right under the box and never over it (rule
 * R30). It is the same on iPhone and Android; use chips when there are only a few choices.
 */
export function SelectField(props: SelectFieldProps) {
  const { label, tone = 'plain', note, options, value, onChange, noneLabel, clearLabel } = props;
  const { hideLabel } = props;
  const look = fieldLabelLook(tone);
  const { boxRef, anchor, open, close } = usePopupAnchor();
  const chosen = options.find((option) => option.id === value);
  const rows: DropdownRow[] = [
    ...(noneLabel ? [{ id: '__none__', label: noneLabel }] : []),
    ...options,
  ];

  return (
    <View className={look.gap}>
      {hideLabel ? null : (
        <Text className={`text-label ${look.text}`}>
          {label}
          {note ? <Text className="font-normal text-muted"> {note}</Text> : null}
        </Text>
      )}
      <View ref={boxRef} collapsable={false}>
        <SelectBox
          {...props}
          chosen={chosen?.label}
          showCaret={!(chosen && clearLabel)}
          open={anchor !== undefined}
          onOpen={open}
        />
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
      {anchor ? (
        <DropdownCard
          anchor={anchor}
          rows={rows}
          label={label}
          selected={selectedRow(
            options.map((option) => option.id),
            value,
            Boolean(noneLabel),
          )}
          onPick={(index) => {
            close();
            const row = rows[index];
            onChange(row && row.id !== '__none__' ? row.id : undefined);
          }}
          onClose={close}
        />
      ) : null}
    </View>
  );
}

type SelectBoxProps = SelectFieldProps & {
  chosen: string | undefined;
  showCaret: boolean;
  open: boolean;
  onOpen: () => void;
};

/** The box itself: the chosen word with its drawing, or the placeholder, and the arrows. */
function SelectBox(props: SelectBoxProps) {
  const { label, placeholder, icon, chosen, showCaret, open, onOpen, testID, disabled, caret } =
    props;
  const theme = useTheme();
  const box = { focused: open, disabled };
  return (
    <Pressable
      onPress={onOpen}
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${chosen ?? placeholder}`}
      accessibilityState={{ expanded: open, disabled }}
      disabled={disabled}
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
      {showCaret ? (
        <Icon
          name={caret === 'down' ? 'caret-down' : 'caret-up-down'}
          size={16}
          color={theme.foreground}
        />
      ) : null}
    </Pressable>
  );
}

function ClearMark() {
  const theme = useTheme();
  return <Icon name="close" size={16} color={theme.muted} />;
}
