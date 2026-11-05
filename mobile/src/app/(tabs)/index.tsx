import { View } from 'react-native';

import { ScreenPlaceholder } from '@/components/ui/screen-placeholder';
import { HomeTopBar } from '@/features/home/home-top-bar';
import { useTranslation } from '@/i18n';

export default function HomeScreen() {
  const { t } = useTranslation();

  return (
    <View className="flex-1 bg-background">
      <HomeTopBar />
      <ScreenPlaceholder title={t('home.title')} message={t('common.comingSoon')} />
    </View>
  );
}
