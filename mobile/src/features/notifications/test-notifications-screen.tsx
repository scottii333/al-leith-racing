import { useMemo } from 'react';
import { Alert, Linking, ScrollView, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PageHeader } from '@/components/ui/page-header';
import { size, spacing } from '@/constants/theme';
import { useFeedPosts } from '@/features/members/feed-post';
import { useListedHorses } from '@/features/public-content/listed-horses';
import { SettingsGroup, SettingsRow } from '@/features/settings/settings-rows';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useTranslation } from '@/i18n';
import { useContent } from '@/lib/content/use-content';
import { getUpcomingRaceDays, todayIso } from '@/lib/data/race-days';
import {
  askNotificationPermission,
  type LocalNotice,
  showLocalNotification,
} from '@/lib/notifications';

import type { Notice } from './notifications';
import { buildTestNotices, toLocalNotice } from './test-notices';
import { noticeWinsOf } from './win-notice';

/** Seconds between notifications with "Send all", so the phone can be locked in between. */
const GAP_SECONDS = 5;

/** The title and body on two lines, as the lock screen shows them. */
const preview = ({ title, body }: LocalNotice) => `${title}\n${body}`;

function useTestNotices(): Notice[] {
  // The newest update from our server; with none loaded, the update kinds are left out.
  const { posts } = useFeedPosts();
  const { content } = useContent();
  const listed = useListedHorses();
  return useMemo(() => {
    const upcoming = getUpcomingRaceDays(todayIso());
    // After the last listed race day, the most recent one still shows what the words look like.
    const raceDays = upcoming.length ? upcoming : getUpcomingRaceDays('').reverse();
    return buildTestNotices({
      wins: noticeWinsOf(content).slice(0, 1),
      raceDays,
      horses: listed,
      posts: posts ?? [],
      team: content.trainers.map((trainer) => ({ name: trainer.fullName })),
    });
  }, [posts, content, listed]);
}

/** Asks for permission, then shows the notices `gap` seconds apart (at once when `gap` is 0). */
function useSend() {
  const { t, language } = useTranslation();
  return async (notices: readonly Notice[], gap: number) => {
    if (!(await askNotificationPermission(t('testNotifications.channel')))) {
      Alert.alert(t('testNotifications.denied'), undefined, [
        { text: t('settings.cancel'), style: 'cancel' },
        { text: t('testNotifications.openSettings'), onPress: () => void Linking.openSettings() },
      ]);
      return;
    }
    await Promise.all(
      notices.map((notice, index) =>
        // The first one waits too, so there is time to lock the phone.
        showLocalNotification(toLocalNotice(notice, language), gap * (index + 1)),
      ),
    );
  };
}

/**
 * Development builds only (decision 0046): shows on this phone what each kind of notification
 * will look like on the lock screen and as a banner. Nothing leaves the phone.
 */
export function TestNotificationsScreen() {
  const { t, language } = useTranslation();
  const insets = useSafeAreaInsets();
  const edges = useSafePadding({ top: spacing.sm, side: spacing.md });
  const notices = useTestNotices();
  const send = useSend();

  return (
    <ScrollView
      className="bg-background"
      contentInsetAdjustmentBehavior="never"
      contentContainerClassName="gap-lg self-center"
      contentContainerStyle={{
        ...edges,
        width: '100%',
        paddingBottom: insets.bottom + size.tabBar + spacing.xl,
      }}
    >
      <PageHeader
        title={t('testNotifications.title')}
        backLabel={t('testNotifications.back')}
        fallback="/members/settings"
      />
      <Text className="text-body text-muted">{t('testNotifications.intro')}</Text>
      <SettingsGroup title={t('testNotifications.kinds')}>
        {notices.map((notice) => (
          <SettingsRow
            key={notice.key}
            label={t(`testNotifications.${notice.kind}`)}
            sub={preview(toLocalNotice(notice, language))}
            icon="bell-ringing"
            kind="action"
            onPress={() => void send([notice], 0)}
          />
        ))}
      </SettingsGroup>
      <SettingsGroup footnote={t('testNotifications.sendAllSub')}>
        <SettingsRow
          label={t('testNotifications.sendAll')}
          icon="timer"
          kind="action"
          onPress={() => void send(notices, GAP_SECONDS)}
        />
      </SettingsGroup>
    </ScrollView>
  );
}
