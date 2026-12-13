import { Image, type ImageSource } from 'expo-image';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, SectionList, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Logo } from '@/components/ui/logo';
import { PageHeader } from '@/components/ui/page-header';
import { size, spacing } from '@/constants/theme';
import { firstPhoto } from '@/features/members/sample-posts';
import { getAllPosts } from '@/features/post/all-posts';
import { TrainerPhoto } from '@/features/team/trainer-photo';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useToday } from '@/hooks/use-today';
import { useTranslation } from '@/i18n';
import { getUpcomingRaceDays } from '@/lib/data/race-days';
import { horsePhoto, stableHorsesOf } from '@/lib/data/stable-horses';
import { ownTrainerKey, useSession } from '@/lib/session';
import type { TeamMember } from '@/lib/data/team';
import { getLatestWins } from '@/lib/data/wins';

import { buildNotices, buildVisitorNotices, type Notice, noticeWords } from './notifications';

const AVATAR = size.avatar;
// The newest few start as unread, until our server keeps track of what each member has seen.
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

/** Members see the club's news for them; visitors see only public wins. */
function useNotices(visitor: boolean): Notice[] {
  const session = useSession();
  // A trainer hears about their own horses; owners and the admin hear about every update.
  const trainer = session ? ownTrainerKey(session) : undefined;
  const today = useToday();
  return useMemo(
    () =>
      visitor
        ? buildVisitorNotices(getLatestWins(VISITOR_WINS))
        : buildNotices({
            raceDays: getUpcomingRaceDays(today),
            myHorses: trainer ? stableHorsesOf(trainer) : [],
            posts: getAllPosts(),
            me: trainer,
          }),
    [visitor, trainer, today],
  );
}

/**
 * The bell on Home: what is new, newest first, and tapping one opens it. `visitor` is for people
 * who are not signed in, who see only public wins.
 */
export function NotificationsScreen({ visitor = false }: { visitor?: boolean }) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const column = useColumnPadding();
  const notices = useNotices(visitor);
  const [read, setRead] = useState<ReadonlySet<string>>(
    () => new Set(notices.slice(UNREAD_AT_START).map((notice) => notice.key)),
  );
  const sections = [
    { title: t('notifications.new'), data: notices.filter((notice) => !read.has(notice.key)) },
    { title: t('notifications.earlier'), data: notices.filter((notice) => read.has(notice.key)) },
  ].filter((section) => section.data.length > 0);

  return (
    <SectionList
      className="bg-background"
      sections={sections}
      keyExtractor={(notice) => notice.key}
      renderItem={({ item }) => (
        <NoticeRow
          notice={item}
          unread={!read.has(item.key)}
          onSeen={() => setRead((before) => new Set(before).add(item.key))}
        />
      )}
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
            fallback={visitor ? '/home' : '/members/home'}
          />
        </View>
      }
      ListEmptyComponent={
        <Text className={`${COLUMN} pt-md text-body text-muted`} style={column}>
          {t('notifications.empty')}
        </Text>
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
 * Who did it, what happened, and a small photo. Rows are flat with a thin line under each;
 * one not opened yet is tinted edge to edge and has a dot.
 */
function NoticeRow({
  notice,
  unread,
  onSeen,
}: {
  notice: Notice;
  unread: boolean;
  onSeen: () => void;
}) {
  const { t, language } = useTranslation();
  const router = useRouter();
  const column = useColumnPadding();
  const { who, text, href } = noticeWords(notice, language);
  const person = noticePerson(notice);
  const photo = noticePhoto(notice);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${who} ${text}${unread ? `, ${t('notifications.unread')}` : ''}`}
      onPress={() => {
        onSeen();
        router.push(href);
      }}
      className={`active:opacity-70 ${unread ? 'bg-tint' : ''}`}
    >
      <View
        className={`${COLUMN} min-h-touch flex-row items-center gap-compact py-compact`}
        style={column}
      >
        {person ? (
          <TrainerPhoto member={person} size={AVATAR} corner={AVATAR / 2} />
        ) : (
          <View
            className="items-center justify-center rounded-full bg-hero-logo-tile"
            style={{ width: AVATAR, height: AVATAR }}
          >
            <Logo size={AVATAR * 0.7} alt="" />
          </View>
        )}
        <Text className="flex-1 text-label font-normal text-foreground">
          <Text className="font-semibold">{who}</Text> {text}
        </Text>
        {photo ? (
          <Image
            source={photo}
            contentFit="cover"
            style={{ width: AVATAR, height: AVATAR, borderRadius: spacing.sm }}
          />
        ) : null}
        {unread ? <View className="h-sm w-sm rounded-full bg-error" /> : null}
      </View>
      {/* A drawn line, not a border, so only the bottom edge shows across the full width. */}
      <View className="h-hair bg-hairline" />
    </Pressable>
  );
}

/** The trainer shown at the start of the row, or nothing when the news is from the club. */
function noticePerson(notice: Notice): TeamMember | undefined {
  if (notice.kind === 'newPost') return notice.post.author;
  if (notice.kind === 'postLiked' || notice.kind === 'newComment') return notice.by;
  return undefined;
}

/** The small photo at the end of the row: the update's or the horse's. */
function noticePhoto(notice: Notice): ImageSource | undefined {
  if (notice.kind === 'horseAdded') return horsePhoto(notice.horse);
  if (notice.kind === 'raceDay' || notice.kind === 'newWin') return undefined;
  return firstPhoto(notice.post);
}
