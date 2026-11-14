import { Linking, ScrollView, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PageHeader } from '@/components/ui/page-header';
import { size, spacing } from '@/constants/theme';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useTranslation } from '@/i18n';
import { useSession } from '@/lib/session';
import { CONTACT, whatsappLink } from '@/lib/data/contact';

import { settingsHref } from './settings-href';
import { SettingsGroup, SettingsRow } from './settings-rows';

/** Settings › Contact us: WhatsApp, email and Instagram, the same as the website's contact page. */
export function ContactScreen() {
  const { t } = useTranslation();
  const session = useSession();
  const insets = useSafeAreaInsets();
  const { isTablet } = useScreenSize();
  const edges = useSafePadding({ top: spacing.sm, side: isTablet ? spacing.xl : spacing.md });

  return (
    <ScrollView
      className="bg-background"
      contentInsetAdjustmentBehavior="never"
      contentContainerClassName="gap-lg self-center tablet:max-w-form"
      contentContainerStyle={{
        ...edges,
        width: '100%',
        paddingBottom: insets.bottom + size.tabBar + spacing.xl,
      }}
    >
      <PageHeader
        title={t('contact.title')}
        backLabel={t('contact.back')}
        backTo={settingsHref(session)}
      />
      <Text className="text-body text-muted">{t('contact.intro')}</Text>
      <SettingsGroup>
        <SettingsRow
          label={t('contact.whatsapp')}
          sub={t('contact.whatsappSub', { number: CONTACT.whatsappDisplay })}
          icon={{ ios: 'phone.bubble', android: 'chat' }}
          kind="external"
          onPress={() => void Linking.openURL(whatsappLink())}
        />
        <SettingsRow
          label={t('contact.email')}
          sub={CONTACT.email}
          icon={{ ios: 'envelope', android: 'mail' }}
          kind="external"
          onPress={() => void Linking.openURL(`mailto:${CONTACT.email}`)}
        />
        <SettingsRow
          label={t('contact.instagram')}
          sub={CONTACT.instagramHandle}
          icon={{ ios: 'camera', android: 'photo_camera' }}
          kind="external"
          onPress={() => void Linking.openURL(CONTACT.instagramUrl)}
        />
      </SettingsGroup>
    </ScrollView>
  );
}
