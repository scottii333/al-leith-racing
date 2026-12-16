import { FlatList, Pressable, Text, View } from 'react-native';

import { arrowForward } from '@/components/ui/arrow-icons';
import { Icon } from '@/components/ui/icon';
import { size } from '@/constants/theme';
import { pluralForm } from '@/features/races/race-text';
import { useOpenScreen } from '@/hooks/use-open-screen';
import { useTabBarSpace } from '@/hooks/use-tab-bar-space';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import { opensProfile, type Person, personKey, useMe } from '@/lib/person';
import { useSession } from '@/lib/session';

import { SheetTitle } from './comments-sheet';
import { type LikeLine, likeLine } from './like-line';
import { PersonAvatar, usePersonName } from './person-avatar';
import { SheetNotLoaded, useSheetPost } from './sheet-post';

const AVATAR = size.avatar;

/**
 * Who liked a post, in a sheet: the person's own row when they like it, then how many others do. Our
 * server does not list the others' names yet.
 */
export function LikesSheet({ postKey }: { postKey: string | undefined }) {
  const { t } = useTranslation();
  // On Android the tab bar stays over the sheet, so the last row stays above it.
  const tabBar = useTabBarSpace();
  const sheet = useSheetPost(postKey);
  const me = useMe();
  const line = sheet.post ? likeLine(sheet.post.likes, me) : undefined;
  const likers = line?.kind === 'mine' ? [line.me] : [];

  return (
    <View className="flex-1 bg-surface">
      <FlatList
        // A sheet has no notch to avoid, so the list starts right under the title.
        contentInsetAdjustmentBehavior="never"
        className="flex-1"
        ListHeaderComponent={<SheetTitle title={t('likes.title')} />}
        stickyHeaderIndices={[0]}
        data={likers}
        keyExtractor={personKey}
        renderItem={({ item }) => <LikerRow person={item} />}
        contentContainerClassName="px-md pb-sm"
        contentContainerStyle={{ paddingBottom: tabBar }}
        ListEmptyComponent={<NoLikers sheet={sheet} line={line} />}
        ListFooterComponent={<OtherLikes line={line} />}
      />
    </View>
  );
}

type SheetPost = ReturnType<typeof useSheetPost>;

/** In place of the rows: the update while it loads, "No likes yet.", or nothing when only others like it. */
function NoLikers({ sheet, line }: { sheet: SheetPost; line: LikeLine | undefined }) {
  const { t } = useTranslation();
  if (!sheet.post) return <SheetNotLoaded sheet={sheet} />;
  if (line) return null;
  return <Text className="pt-lg text-center text-body text-muted">{t('likes.empty')}</Text>;
}

/** "2 others" under the person's own row, or "3 likes" without it, as our server gives only how many. */
function OtherLikes({ line }: { line: LikeLine | undefined }) {
  const { t, language } = useTranslation();
  const count = line?.kind === 'mine' ? line.others : (line?.count ?? 0);
  if (count === 0) return null;
  const words =
    line?.kind === 'mine'
      ? t(`likes.others.${pluralForm(count, language)}`, { count: String(count) })
      : t(`members.post.likeCount.${pluralForm(count, language)}`, { count: String(count) });
  return <Text className="pt-sm text-label text-muted">{words}</Text>;
}

/**
 * A liker's initials with a heart, their name and role. A trainer's row opens their profile, for
 * owners and the admin, or for the trainer themself (rule R3).
 */
function LikerRow({ person }: { person: Person }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const openScreen = useOpenScreen();
  const session = useSession();
  const name = usePersonName()(person);
  const caption = t(`members.roles.${person.role ?? 'owner'}`);
  const content = (
    <>
      <View>
        <PersonAvatar person={person} size={AVATAR} />
        <View className="absolute -bottom-xs -end-xs rounded-full border-2 border-surface bg-error p-xs">
          <Icon name="heart" size={9} color={theme['hero-text']} filled />
        </View>
      </View>
      <View className="flex-1">
        <Text className="text-label text-foreground">{name}</Text>
        <Text className="text-caption text-muted">{caption}</Text>
      </View>
    </>
  );
  const row = 'min-h-touch flex-row items-center gap-compact py-sm';
  if (!opensProfile(person, session)) {
    return (
      <View accessible accessibilityLabel={`${name}, ${caption}`} className={row}>
        {content}
      </View>
    );
  }
  const open = () => openScreen(`/members/member/${person.id}`, { closeSheet: true });
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('community.open', { name })}
      onPress={open}
      className={`${row} active:opacity-70`}
    >
      {content}
      <Icon name={arrowForward()} size={14} color={theme.muted} />
    </Pressable>
  );
}
