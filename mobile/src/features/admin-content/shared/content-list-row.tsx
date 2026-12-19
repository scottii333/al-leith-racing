import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { arrowForward } from '@/components/ui/arrow-icons';
import { Icon } from '@/components/ui/icon';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';

import { contentRowLabel } from './content-row-label';
import { HiddenPill } from './hidden-pill';

type ContentListRowProps = {
  /** The name in bold: a trainer, a horse or a race. */
  title: string;
  /** The line under it in the lighter colour, such as the horse a trainer is known for. */
  sub?: string;
  /** A hidden item keeps its place in the list, in the lighter colour, with a "Hidden" pill. */
  hidden?: boolean;
  /** The round photo or drawing at the start. */
  leading?: ReactNode;
  onPress: () => void;
};

/** One item in an admin content list: its picture, name and line, "Hidden" when it is, and an arrow to its editor. */
export function ContentListRow({
  title,
  sub,
  hidden = false,
  leading,
  onPress,
}: ContentListRowProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={contentRowLabel({
        open: t('admin.open', { name: title }),
        sub,
        hidden: hidden ? t('adminContent.hidden') : undefined,
      })}
      onPress={onPress}
      className="min-h-touch flex-row items-center gap-compact px-md py-compact active:opacity-70"
    >
      {leading}
      <View className="flex-1 gap-hair">
        <Text className={`text-body font-semibold ${hidden ? 'text-muted' : 'text-foreground'}`}>
          {title}
        </Text>
        {sub ? <Text className="text-caption text-muted">{sub}</Text> : null}
      </View>
      {hidden ? <HiddenPill /> : null}
      <Icon name={arrowForward()} size={14} color={theme.muted} />
    </Pressable>
  );
}
