import { FlatList, Pressable, Text, View } from 'react-native';

import { arrowForward } from '@/components/ui/arrow-icons';
import { Icon } from '@/components/ui/icon';
import { LogoAvatar } from '@/components/ui/logo-avatar';
import { LoadProblem } from '@/components/ui/load-problem';
import { size } from '@/constants/theme';
import { useOpenScreen } from '@/hooks/use-open-screen';
import { useSlowWait } from '@/hooks/use-slow-wait';
import { useTabBarSpace } from '@/hooks/use-tab-bar-space';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import { type Liker, useLikers } from '@/lib/api/likers';
import { loadState } from '@/lib/api/load-state';
import { opensProfile, personKey } from '@/lib/person';
import { useSession } from '@/lib/session';

import { SheetTitle } from './comments-sheet';
import { usePersonName } from './person-avatar';
import { PersonRowsShape, SheetNotLoaded, useSheetPost } from './sheet-post';

const AVATAR = size.avatar;
const NONE: readonly Liker[] = [];

/**
 * Who liked an update, newest first, in a sheet, from our server. Everyone who may see the update
 * sees every name, the trainer who posted it included (rule R6).
 */
export function LikesSheet({ postKey }: { postKey: string | undefined }) {
  const { t } = useTranslation();
  // On Android the tab bar stays over the sheet, so the last row stays above it.
  const tabBar = useTabBarSpace();
  const sheet = useSheetPost(postKey);
  const liked = useLikers(sheet.post?.key);
  // A removed update keeps no list, even one saved earlier.
  const likers = liked.deadEnd ? NONE : (liked.likers ?? NONE);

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
        onEndReached={liked.loadMore}
        onEndReachedThreshold={0.5}
        contentContainerClassName="px-md pb-sm"
        contentContainerStyle={{ paddingBottom: tabBar }}
        ListEmptyComponent={
          sheet.post ? <LikersNotShown liked={liked} /> : <SheetNotLoaded sheet={sheet} />
        }
      />
    </View>
  );
}

/** In place of the list when it is empty: the shimmer, the problem, or "No likes yet." */
function LikersNotShown({ liked }: { liked: ReturnType<typeof useLikers> }) {
  const { t } = useTranslation();
  const slow = useSlowWait(liked.waiting);
  const state = loadState({ loaded: liked.likers !== undefined, slow, failed: liked.failed });
  if (liked.deadEnd === 'refused')
    return (
      <Text className="pt-lg text-center text-body text-muted">{t('saveProblem.refused')}</Text>
    );
  if (liked.deadEnd === 'gone')
    return (
      <Text className="pt-lg text-center text-body text-muted">{t('members.post.notFound')}</Text>
    );
  if (state === 'shimmer') return <PersonRowsShape />;
  if (state === 'problem')
    return (
      <View className="pt-lg">
        <LoadProblem title={t('likes.cantLoad')} onRetry={liked.reload} />
      </View>
    );
  if (state !== 'ready') return null;
  return <Text className="pt-lg text-center text-body text-muted">{t('likes.empty')}</Text>;
}

/**
 * A liker's photo, or the logo when they have none, with a heart, their name and role. A trainer's row opens their profile, for
 * owners and the admin, or for the trainer themself (rule R3).
 */
function LikerRow({ person }: { person: Liker }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const openScreen = useOpenScreen();
  const session = useSession();
  const name = usePersonName()(person);
  const caption = t(`members.roles.${person.role}`);
  const content = (
    <>
      <View>
        <LogoAvatar size={AVATAR} photoUrl={person.photoUrl} />
        <View className="absolute -bottom-xs -end-xs rounded-full border-2 border-surface bg-error p-xs">
          <Icon name="heart" size={9} color={theme['hero-text']} filled />
        </View>
      </View>
      <View className="flex-1">
        <Text className="text-row-name text-foreground">{name}</Text>
        <Text className="text-row-note text-muted">{caption}</Text>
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
