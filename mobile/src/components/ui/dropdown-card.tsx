import { useRef } from 'react';
import { Pressable, ScrollView, type ScrollViewInstance, Text, View } from 'react-native';

import { dropdownHeight, firstOffset } from '@/components/ui/dropdown-layout';
import { Icon, type IconName } from '@/components/ui/icon';
import { PopupCard } from '@/components/ui/popup-card';
import { popupCardLook } from '@/components/ui/popup-card-look';
import type { WheelAnchor } from '@/components/ui/wheel-placement';
import { size } from '@/constants/theme';
import { useLiquidGlass } from '@/hooks/use-liquid-glass';
import { useTheme } from '@/hooks/use-theme';

export type DropdownRow = {
  id: string;
  label: string;
  /** Our own drawing beside the word; rows with one are laid out two to a line, as the feelings are. */
  icon?: IconName;
};

type DropdownCardProps = {
  anchor: WheelAnchor;
  rows: readonly DropdownRow[];
  /** The index of the chosen row, or nothing. */
  selected: number | undefined;
  /** What a screen reader calls the list, such as "Sex". */
  label: string;
  onPick: (index: number) => void;
  onClose: () => void;
};

const SIZES = { rowHeight: size.dropRow, pad: size.dropPad };
const TILE_HEIGHT = 48;
const TILE_PAD = 8;

/**
 * The choices card under a choice box, as on the canvas: one row per choice with a check beside
 * the chosen one, or two tiles to a line when the rows have drawings. A long list scrolls.
 */
export function DropdownCard(props: DropdownCardProps) {
  const { anchor, rows, onClose } = props;
  const grid = rows.some((row) => row.icon);
  const height = grid
    ? TILE_PAD * 2 + Math.ceil(rows.length / 2) * TILE_HEIGHT
    : dropdownHeight(rows.length, SIZES);
  return (
    <PopupCard anchor={anchor} width={anchor.width} height={height} onClose={onClose}>
      {grid ? <TileList {...props} /> : <RowList {...props} />}
    </PopupCard>
  );
}

function RowList({ rows, selected, label, onPick }: DropdownCardProps) {
  const theme = useTheme();
  const list = useRef<ScrollViewInstance>(null);
  return (
    <ScrollView
      ref={list}
      role="list"
      accessibilityLabel={label}
      contentContainerStyle={{ paddingVertical: size.dropPad }}
      onLayout={({ nativeEvent }) =>
        list.current?.scrollTo({
          y: firstOffset(selected, rows.length, nativeEvent.layout.height, SIZES),
          animated: false,
        })
      }
    >
      {rows.map((row, index) => (
        <Pressable
          key={row.id}
          role="option"
          aria-selected={index === selected}
          accessibilityLabel={row.label}
          testID={`option-${row.id}`}
          onPress={() => onPick(index)}
          className="flex-row items-center active:opacity-70"
          style={{ height: size.dropRow, paddingStart: 19 }}
        >
          <View style={{ width: 23 }}>
            {index === selected ? <Icon name="check" size={16} color={theme.foreground} /> : null}
          </View>
          <Text numberOfLines={1} className="flex-1 pe-md text-body text-foreground">
            {row.label}
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

function TileList({ rows, selected, label, onPick }: DropdownCardProps) {
  const theme = useTheme();
  const look = popupCardLook(useLiquidGlass(), theme.foreground);
  return (
    <View role="list" accessibilityLabel={label} className="flex-row flex-wrap p-sm">
      {rows.map((row, index) => (
        <Pressable
          key={row.id}
          role="option"
          aria-selected={index === selected}
          accessibilityLabel={row.label}
          testID={`option-${row.id}`}
          onPress={() => onPick(index)}
          className={`w-1/2 flex-row items-center gap-compact rounded-lg px-compact active:opacity-70 ${look.tileClass(index === selected)}`}
          style={{
            height: TILE_HEIGHT,
            borderCurve: 'continuous',
            ...look.tileStyle(index === selected),
          }}
        >
          {row.icon ? <Icon name={row.icon} size={24} color={theme.primary} /> : null}
          <Text numberOfLines={1} className="flex-1 text-body text-foreground">
            {row.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
