import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';

import { LoadProblem } from '@/components/ui/load-problem';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { useSlowWait } from '@/hooks/use-slow-wait';
import { useTranslation } from '@/i18n';
import { type ServerNotice, useNotices } from '@/lib/api/notifications';
import { useContent } from '@/lib/content/use-content';
import { getSeenWins, saveSeenWins } from '@/lib/notifications/seen-wins';

import { ActorAvatar, ClubAvatar } from './notice-avatar';
import { NoticeList } from './notice-list';
import { NoticePlaceholders } from './notice-placeholder';
import type { Line } from './notice-row';
import {
  buildVisitorNotices,
  firstShown,
  isNewRow,
  noticeWords,
  withArrivals,
} from './notifications';
import { PushRow } from './push-row';
import { serverNoticeWords } from './server-notice-words';
import { useMarkRead } from './use-mark-read';
import { newWinSlugs, shownWinSlugs, VISITOR_WINS } from './visitor-new-wins';
import { noticeWinsOf } from './win-notice';

/**
 * The bell's page: what is new, newest first, and tapping one opens it. Members read theirs from
 * our server; `visitor` is for people who are not signed in, who see only public wins.
 */
export function NotificationsScreen({ visitor = false }: { visitor?: boolean }) {
  return visitor ? <VisitorNotifications /> : <MemberNotifications />;
}

function VisitorNotifications() {
  const { language } = useTranslation();
  const { content } = useContent();
  const notices = useMemo(
    () => buildVisitorNotices(noticeWinsOf(content).slice(0, VISITOR_WINS)),
    [content],
  );
  const shown = useMemo(() => shownWinSlugs(content.wins), [content]);
  // Decided once, before this visit marks the wins seen, so they stay under New while it is open.
  const [fresh] = useState(() => new Set(newWinSlugs(shown, getSeenWins())));
  const [read, setRead] = useState<ReadonlySet<string>>(
    () =>
      new Set(
        notices
          .filter((notice) => notice.kind !== 'newWin' || !fresh.has(notice.win.slug))
          .map((notice) => notice.key),
      ),
  );
  useEffect(() => {
    if (shown.length > 0) saveSeenWins(shown);
  }, [shown]);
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
      header={<PushRow />}
    />
  );
}

/** The member's notifications from our server: shimmer while they load, or a way to try again. */
function MemberNotifications() {
  const { t } = useTranslation();
  const server = useNotices();
  const slow = useSlowWait(server.waiting);
  // Taken here, before any answer, so this visit's own answer is never counted as an old one.
  const [openedAt] = useState(() => Date.now());
  if (server.notices) {
    return <MemberList notices={server.notices} server={server} openedAt={openedAt} />;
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
 * Once this visit's answer is on screen, everything is marked read, so the bell's number goes at
 * once. The rows that were new stay under New until the person opens them or leaves; rows that
 * arrive later (pull down, back to the app) join New first.
 */
function MemberList({ notices, server, openedAt }: MemberListProps) {
  const { language } = useTranslation();
  const { content } = useContent();
  const holdsWin = useMemo(() => {
    const slugs = new Set(content.wins.map((win) => win.slug));
    return (slug: string) => slugs.has(slug);
  }, [content]);
  const pull = usePullRefresh(server.reload, server.failed);
  const [shown, setShown] = useState(() => firstShown(notices));
  const grown = withArrivals(shown, notices);
  if (grown !== shown) setShown(grown);
  const [opened, setOpened] = useState<ReadonlySet<string>>(() => new Set());
  useMarkRead({
    anyUnread: notices.some((notice) => notice.unread),
    fetching: server.fetching,
    failed: server.failed,
    answeredAt: server.answeredAt,
    openedAt,
  });

  const lines = notices.map((notice): Line => {
    const { who, text, href } = serverNoticeWords(notice, language, holdsWin);
    return {
      key: notice.id,
      who,
      text,
      href,
      unread: isNewRow(notice, shown.fresh, opened),
      avatar: <ActorAvatar photoUrl={notice.actorPhotoUrl} />,
    };
  });
  return (
    <NoticeList
      lines={lines}
      fallback="/members/home"
      onOpen={(line) => setOpened((before) => new Set(before).add(line.key))}
      pull={pull}
    />
  );
}

type MemberListProps = {
  notices: ServerNotice[];
  server: ReturnType<typeof useNotices>;
  openedAt: number;
};
