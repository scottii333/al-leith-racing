import { Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { size } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';

const ICON = 40;

/** The empty picker: the horse sign and one line in the middle, with Add horse right under them. */
export function HorsePickerEmpty({ onAdd }: { onAdd: () => void }) {
  const { t } = useTranslation();
  const theme = useTheme();
  return (
    <View className="flex-1 items-center justify-center gap-md">
      <View
        className="items-center justify-center rounded-full bg-tint"
        style={{ width: size.thumbLarge, height: size.thumbLarge }}
      >
        <Icon name="horse" size={ICON} color={theme.primary} />
      </View>
      <Text className="text-center text-body text-muted">{t('horses.empty')}</Text>
      <Button
        variant="secondary"
        title={t('addHorse.short')}
        onPress={onAdd}
        testID="picker-add-horse"
      />
    </View>
  );
}
