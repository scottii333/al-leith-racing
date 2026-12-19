import { Pressable, Text, View } from 'react-native';

import { fieldBoxClass, fieldBoxStyle } from '@/components/ui/field-box';
import {
  monthRows,
  monthToRow,
  rowToMonth,
  rowToYear,
  yearRows,
  yearToRow,
} from '@/components/ui/month-year-rows';
import { Icon } from '@/components/ui/icon';
import { PopupCard } from '@/components/ui/popup-card';
import { usePopupAnchor } from '@/components/ui/use-popup-anchor';
import { WheelBand, WheelColumn } from '@/components/ui/wheel-column';
import { size } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type MonthYearFieldProps = {
  /** 1 to 12, or nothing for "Any month". */
  month?: number;
  /** A year, or nothing for "Any year". */
  year?: number;
  /** The years that may be chosen, oldest first. */
  years: readonly number[];
  /** The twelve month names in the phone's language, January first. */
  monthNames: readonly string[];
  anyMonth: string;
  anyYear: string;
  /** What a screen reader calls each box, such as "Month" and "Year". */
  monthLabel: string;
  yearLabel: string;
  onChange: (next: { month?: number; year?: number }) => void;
};

/**
 * A month box and a year box side by side. Either opens one card right under the pair (rule R30)
 * with a month wheel and a year wheel; each can stay on "Any" while the other is chosen.
 */
export function MonthYearField(props: MonthYearFieldProps) {
  const { month, year, years, monthNames, anyMonth, anyYear, monthLabel, yearLabel, onChange } =
    props;
  const { boxRef, anchor, open, close } = usePopupAnchor();
  const isOpen = anchor !== undefined;
  const months = monthRows(anyMonth, monthNames);
  const monthText = month === undefined ? undefined : monthNames[month - 1];

  return (
    <View>
      <View ref={boxRef} collapsable={false} className="flex-row gap-md">
        <MonthYearBox
          testID="filter-month"
          label={monthLabel}
          shown={monthText}
          placeholder={anyMonth}
          open={isOpen}
          onOpen={open}
        />
        <MonthYearBox
          testID="filter-year"
          label={yearLabel}
          shown={year === undefined ? undefined : String(year)}
          placeholder={anyYear}
          open={isOpen}
          onOpen={open}
        />
      </View>
      {anchor ? (
        <PopupCard anchor={anchor} width={anchor.width} height={size.yearWheel} onClose={close}>
          <WheelBand />
          <View className="flex-1 flex-row px-md">
            <WheelColumn
              testID="filter-month-wheel"
              label={monthLabel}
              values={months}
              index={monthToRow(month)}
              onSettle={(row) => onChange({ month: rowToMonth(row), year })}
            />
            <WheelColumn
              testID="filter-year-wheel"
              label={yearLabel}
              values={yearRows(anyYear, years)}
              index={yearToRow(year, years)}
              onSettle={(row) => onChange({ month, year: rowToYear(row, years) })}
            />
          </View>
        </PopupCard>
      ) : null}
    </View>
  );
}

type BoxProps = {
  testID: string;
  label: string;
  /** The chosen word, or nothing while it is on "Any". */
  shown: string | undefined;
  placeholder: string;
  open: boolean;
  onOpen: () => void;
};

/** One of the two boxes: the chosen word in ink, or "Any" in the muted colour, and a down arrow. */
function MonthYearBox({ testID, label, shown, placeholder, open, onOpen }: BoxProps) {
  const theme = useTheme();
  const box = { focused: open };
  return (
    <Pressable
      onPress={onOpen}
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${shown ?? placeholder}`}
      accessibilityState={{ expanded: open }}
      className={`flex-1 flex-row items-center gap-sm ${fieldBoxClass(box)}`}
      style={fieldBoxStyle(box, theme)}
    >
      <Text
        numberOfLines={1}
        className={`flex-1 text-body ${shown === undefined ? 'text-muted' : 'text-foreground'}`}
      >
        {shown ?? placeholder}
      </Text>
      <Icon name="caret-down" size={16} color={theme.foreground} />
    </Pressable>
  );
}
