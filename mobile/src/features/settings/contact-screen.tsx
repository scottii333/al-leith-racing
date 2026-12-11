import { Alert, Linking, ScrollView, Text } from 'react-native';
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
  // A phone with no mail app (or no WhatsApp) cannot open the link, so the person is told.
  const open = (url: string) =>
    void Linking.openURL(url).catch(() =>
      Alert.alert(t('contact.cannotOpen'), undefined, [{ text: t('contact.ok') }]),
    );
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
          icon="whatsapp"
          kind="external"
          onPress={() => open(whatsappLink())}
        />
        <SettingsRow
          label={t('contact.email')}
          sub={CONTACT.email}
          icon="envelope"
          kind="external"
          onPress={() => open(`mailto:${CONTACT.email}`)}
        />
        <SettingsRow
          label={t('contact.instagram')}
          sub={CONTACT.instagramHandle}
          icon="instagram"
          kind="external"
          onPress={() => open(CONTACT.instagramUrl)}
        />
      </SettingsGroup>
    </ScrollView>
  );
}
