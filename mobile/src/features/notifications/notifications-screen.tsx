import { useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';

import { LoadProblem } from '@/components/ui/load-problem';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { useSlowWait } from '@/hooks/use-slow-wait';
import { useTranslation } from '@/i18n';
import { type ServerNotice, useMarkAllRead, useNotices } from '@/lib/api/notifications';
import { getLatestWins } from '@/lib/data/wins';

import { ActorAvatar, ClubAvatar } from './notice-avatar';
import { NoticeList } from './notice-list';
import { NoticePlaceholders } from './notice-placeholder';
import type { Line } from './notice-row';
import { buildVisitorNotices, isNewRow, noticeWords, withNewlyUnread } from './notifications';
import { serverNoticeWords } from './server-notice-words';

// A visitor's newest few wins start as unread; visitors have no account to keep what they have seen.
const UNREAD_AT_START = 3;
/** How many of the newest wins a visitor sees. */
const VISITOR_WINS = 5;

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
  if (server.notices) {
    return <MemberList notices={server.notices} failed={server.failed} reload={server.reload} />;
  }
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
 * when it opened stay under New until the person opens them, or leaves and comes back.
 */
function MemberList({ notices, failed, reload }: MemberListProps) {
  const { language } = useTranslation();
  const markAllRead = useMarkAllRead();
  const { pulled, refresh } = usePullRefresh(reload);
  const [shownNew, setShownNew] = useState<ReadonlySet<string>>(() =>
    withNewlyUnread(new Set(), notices),
  );
  // After a pull down, rows that arrive new join New before our server marks them read.
  const grown = withNewlyUnread(shownNew, notices);
  if (grown !== shownNew) setShownNew(grown);
  const [opened, setOpened] = useState<ReadonlySet<string>>(() => new Set());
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
      unread: isNewRow(notice, shownNew, opened),
      avatar: <ActorAvatar name={notice.actorName} />,
    };
  });
  return (
    <NoticeList
      lines={lines}
      fallback="/members/home"
      onOpen={(line) => setOpened((before) => new Set(before).add(line.key))}
      refresh={{ pulled, onRefresh: refresh, failed }}
    />
  );
}

type MemberListProps = {
  notices: ServerNotice[];
  failed: boolean;
  reload: () => Promise<unknown>;
};
