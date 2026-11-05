import { Link, Stack } from 'expo-router';
import { Text, View } from 'react-native';

import { useTranslation } from '@/i18n';

export default function Index() {
  const { t } = useTranslation();

  return (
    <View className="flex-1 items-center justify-center gap-md bg-background">
      <Stack.Screen options={{ title: t('home.title') }} />
      <Text className="text-body text-foreground">Edit src/app/index.tsx to edit this screen.</Text>
      <Link href="/sign-in" asChild>
        <Text className="text-label text-primary">{t('home.goToSignIn')}</Text>
      </Link>
    </View>
  );
}
