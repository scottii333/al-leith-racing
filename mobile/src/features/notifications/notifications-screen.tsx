import { type Href, useNavigation, useRouter } from 'expo-router';
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, SectionList, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LoadProblem } from '@/components/ui/load-problem';
import { PageHeader } from '@/components/ui/page-header';
import { size, spacing } from '@/constants/theme';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useSlowWait } from '@/hooks/use-slow-wait';
import { useTranslation } from '@/i18n';
import { type ServerNotice, useMarkAllRead, useNotices } from '@/lib/api/notifications';
import { getLatestWins } from '@/lib/data/wins';

import { ActorAvatar, ClubAvatar } from './notice-avatar';
import { NoticePlaceholders } from './notice-placeholder';
import { tabOfList } from './notice-tab';
import { buildVisitorNotices, noticeWords } from './notifications';
import { serverNoticeWords } from './server-notice-words';

// A visitor's newest few wins start as unread; visitors have no account to keep what they have seen.
const UNREAD_AT_START = 3;
/** How many of the newest wins a visitor sees. */
const VISITOR_WINS = 5;

/** Classes and side padding for the centred column; rows stretch wider so their tint reaches the screen edges. */
const COLUMN = 'w-full self-center tablet:max-w-form';

function useColumnPadding() {
  const { isTablet } = useScreenSize();
  const { paddingLeft, paddingRight } = useSafePadding({
    side: isTablet ? spacing.xl : spacing.md,
  });
  return { paddingLeft, paddingRight };
}

/** One line of the list, whatever it came from. */
type Line = {
  key: string;
  who: string;
  text: string;
  href: Href;
  unread: boolean;
  avatar: ReactNode;
};

/**
 * The bell's page: what is new, newest first, and tapping one opens it. Members read theirs from
 * our server; `visitor` is for people who are not signed in, who see only public wins.
 */
export function NotificationsScreen({ visitor = false }: { visitor?: boolean }) {
  return visitor ? <VisitorNotifications /> : <MemberNotifications />;
}

function VisitorNotifications() {
  const { language } = useTranslation();
  const notices = useMemo(() => buildVisitorNotices(getLatestWins(VISITOR_WINS)), []);
  const [read, setRead] = useState<ReadonlySet<string>>(
    () => new Set(notices.slice(UNREAD_AT_START).map((notice) => notice.key)),
  );
  const lines = notices.map((notice): Line => {
    const { who, text, href } = noticeWords(notice, language);
    return {
      key: notice.key,
      who,
      text,
      href,
      unread: !read.has(notice.key),
      avatar: <ClubAvatar />,
    };
  });
  return (
    <NoticeList
      lines={lines}
      fallback="/home"
      onOpen={(line) => setRead((before) => new Set(before).add(line.key))}
    />
  );
}

/** The member's notifications from our server: shimmer while they load, or a way to try again. */
function MemberNotifications() {
  const { t } = useTranslation();
  const server = useNotices();
  const slow = useSlowWait(server.waiting);
  if (server.notices) return <MemberList notices={server.notices} />;
  return (
    <NoticeList lines={[]} fallback="/members/home">
      {server.failed ? (
        <LoadProblem title={t('notifications.cantLoad')} onRetry={server.reload} />
      ) : slow ? (
        <NoticePlaceholders />
      ) : (
        <View />
      )}
    </NoticeList>
  );
}

/**
 * Opening the list marks everything read, so the bell's number goes at once. The rows that were new
 * when it opened stay under New until the next visit, as in Instagram.
 */
function MemberList({ notices }: { notices: ServerNotice[] }) {
  const { language } = useTranslation();
  const markAllRead = useMarkAllRead();
  const [shownNew] = useState<ReadonlySet<string>>(
    () => new Set(notices.filter((notice) => notice.unread).map((notice) => notice.id)),
  );
  const anyUnread = notices.some((notice) => notice.unread);
  const marking = useRef(false);

  useEffect(() => {
    if (!anyUnread || marking.current) return;
    marking.current = true;
    void markAllRead().finally(() => {
      marking.current = false;
    });
  }, [anyUnread, markAllRead]);

  const lines = notices.map((notice): Line => {
    const { who, text, href } = serverNoticeWords(notice, language);
    return {
      key: notice.id,
      who,
      text,
      href,
      unread: shownNew.has(notice.id) || notice.unread,
      avatar: <ActorAvatar name={notice.actorName} />,
    };
  });
  return <NoticeList lines={lines} fallback="/members/home" />;
}

type NoticeListProps = {
  lines: Line[];
  fallback: Href;
  onOpen?: (line: Line) => void;
  /** Shown in place of the list while it loads or when it could not load. */
  children?: ReactNode;
};

function NoticeList({ lines, fallback, onOpen, children }: NoticeListProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const column = useColumnPadding();
  const sections = [
    { title: t('notifications.new'), data: lines.filter((line) => line.unread) },
    { title: t('notifications.earlier'), data: lines.filter((line) => !line.unread) },
  ].filter((section) => section.data.length > 0);

  return (
    <SectionList
      className="bg-background"
      sections={sections}
      keyExtractor={(line) => line.key}
      renderItem={({ item }) => <NoticeRow line={item} onOpen={() => onOpen?.(item)} />}
      renderSectionHeader={({ section }) => (
        <Text
          accessibilityRole="header"
          className={`${COLUMN} bg-background pb-xs pt-md text-eyebrow uppercase tracking-widest text-muted`}
          style={column}
        >
          {section.title}
        </Text>
      )}
      ListHeaderComponent={
        <View className={COLUMN} style={column}>
          <PageHeader
            title={t('notifications.title')}
            backLabel={t('notifications.back')}
            fallback={fallback}
          />
        </View>
      }
      ListEmptyComponent={
        <View className={COLUMN} style={column}>
          {children ?? (
            <Text className="pt-md text-body text-muted">{t('notifications.empty')}</Text>
          )}
        </View>
      }
      stickySectionHeadersEnabled={false}
      contentInsetAdjustmentBehavior="never"
      contentContainerStyle={{
        paddingTop: insets.top + spacing.sm,
        paddingBottom: insets.bottom + size.tabBar + spacing.xl,
      }}
    />
  );
}

/**
 * Who did it and what happened. Rows are flat with a thin line under each;
 * one not opened yet is tinted edge to edge and has a dot.
 */
function NoticeRow({ line, onOpen }: { line: Line; onOpen: () => void }) {
  const { t } = useTranslation();
  const router = useRouter();
  const navigation = useNavigation();
  const column = useColumnPadding();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${line.who} ${line.text}${line.unread ? `, ${t('notifications.unread')}` : ''}`}
      onPress={() => {
        onOpen();
        const tab = tabOfList(line.href);
        // A tab's own list cannot be pushed from inside another tab, so switch to that tab instead.
        if (tab) navigation.navigate(tab as never);
        else router.push(line.href);
      }}
      className={`active:opacity-70 ${line.unread ? 'bg-tint' : ''}`}
    >
      <View
        className={`${COLUMN} min-h-touch flex-row items-center gap-compact py-compact`}
        style={column}
      >
        {line.avatar}
        <Text className="flex-1 text-label font-normal text-foreground">
          <Text className="font-semibold">{line.who}</Text> {line.text}
        </Text>
        {line.unread ? <View className="h-sm w-sm rounded-full bg-error" /> : null}
      </View>
      {/* A drawn line, not a border, so only the bottom edge shows across the full width. */}
      <View className="h-hair bg-hairline" />
    </Pressable>
  );
}
