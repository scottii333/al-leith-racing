import { Pressable, Text, View } from 'react-native';

import { ErrorText } from '@/components/ui/error-text';
import { fieldBoxClass, fieldBoxStyle } from '@/components/ui/field-box';
import { Icon } from '@/components/ui/icon';
import { usePopupAnchor } from '@/components/ui/use-popup-anchor';
import { startYear, yearChoices } from '@/components/ui/year-choices';
import { YearWheel } from '@/components/ui/year-wheel';
import { useTheme } from '@/hooks/use-theme';

type YearFieldProps = {
  label: string;
  /** Said after the label in a lighter colour, such as "(optional)". */
  note?: string;
  /** Shown while no year is chosen ("Choose a year"). */
  placeholder: string;
  /** The chosen year, or nothing yet. */
  value?: number;
  onChange: (year: number | undefined) => void;
  /** The oldest and the newest year that may be chosen. */
  minYear: number;
  maxYear: number;
  /** Words of the link that clears the year ("Remove"). */
  removeLabel: string;
  error?: string;
  testID?: string;
};

/**
 * A year from a short list, chosen on our own wheel in a card right under the box (rule R30), the
 * same on iPhone and Android. Until one is chosen the box shows words and arrows; after, a grey
 * pill with the year and a Remove link, as on the canvas.
 */
export function YearField(props: YearFieldProps) {
  const { label, note, value, onChange, minYear, maxYear, removeLabel, error, testID } = props;
  const { boxRef, anchor, open, close } = usePopupAnchor();

  const openWheel = () => {
    open();
    if (value === undefined) onChange(startYear(minYear, maxYear));
  };

  return (
    <View className="gap-xs">
      <Text className="text-label text-foreground">
        {label}
        {note ? <Text className="font-normal text-muted"> {note}</Text> : null}
      </Text>
      <View ref={boxRef} collapsable={false}>
        <Pressable
          onPress={openWheel}
          accessibilityRole="button"
          accessibilityLabel={describe(props)}
          accessibilityState={{ expanded: anchor !== undefined }}
        >
          <YearBox {...props} open={anchor !== undefined} />
        </Pressable>
        {value !== undefined ? (
          <Pressable
            testID={testID ? `${testID}-remove` : undefined}
            accessibilityRole="button"
            accessibilityLabel={removeLabel}
            onPress={() => {
              close();
              onChange(undefined);
            }}
            className="absolute end-0 top-0 h-full justify-center px-md active:opacity-70"
          >
            <Text className="text-label text-primary">{removeLabel}</Text>
          </Pressable>
        ) : null}
      </View>
      {anchor && value !== undefined ? (
        <YearWheel
          anchor={anchor}
          label={label}
          years={yearChoices(minYear, maxYear)}
          value={value}
          onChange={onChange}
          onClose={close}
        />
      ) : null}
      <ErrorText text={error} />
    </View>
  );
}

function describe({ label, value, placeholder }: YearFieldProps): string {
  return `${label}, ${value ?? placeholder}`;
}

/** The box: words and arrows while empty, the grey year pill once chosen. */
function YearBox(props: YearFieldProps & { open: boolean }) {
  const { value, placeholder, error, open, testID } = props;
  const theme = useTheme();
  const box = { error: Boolean(error), focused: open };
  return (
    <View
      accessible
      accessibilityLabel={describe(props)}
      testID={testID}
      className={`flex-row items-center justify-between ${value === undefined ? '' : 'pe-xxl'} ${fieldBoxClass(box)}`}
      style={fieldBoxStyle(box, theme)}
    >
      {value === undefined ? (
        <>
          <Text numberOfLines={1} className="flex-1 text-body text-muted">
            {placeholder}
          </Text>
          <Icon name="caret-up-down" size={16} color={theme.foreground} />
        </>
      ) : (
        <View className="shrink rounded-full bg-hairline px-compact py-xs">
          <Text numberOfLines={1} className="text-center text-body text-foreground">
            {value}
          </Text>
        </View>
      )}
    </View>
  );
}
