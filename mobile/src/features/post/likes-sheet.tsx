import { useRouter } from 'expo-router';
import { FlatList, Pressable, Text, View } from 'react-native';

import { arrowForward } from '@/components/ui/arrow-icons';
import { Icon } from '@/components/ui/icon';
import { size } from '@/constants/theme';
import { useTabBarSpace } from '@/hooks/use-tab-bar-space';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import { type Person, personKey } from '@/lib/person';

import { SheetTitle } from './comments-sheet';
import { PersonAvatar, usePersonName } from './person-avatar';
import { usePostReactions } from './post-reactions';
import { SheetNotLoaded, useSheetPost } from './sheet-post';

const AVATAR = size.avatar;

/** Who liked a post, in a sheet. Tapping a person closes the sheet and opens their profile. */
export function LikesSheet({ postKey }: { postKey: string | undefined }) {
  const { t } = useTranslation();
  // On Android the tab bar stays over the sheet, so the last row stays above it.
  const tabBar = useTabBarSpace();
  const sheet = useSheetPost(postKey);
  const { likers } = usePostReactions(sheet.post?.key ?? '');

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
        ListEmptyComponent={
          sheet.post ? (
            <Text className="pt-lg text-center text-body text-muted">{t('likes.empty')}</Text>
          ) : (
            <SheetNotLoaded sheet={sheet} />
          )
        }
      />
    </View>
  );
}

function LikerRow({ person }: { person: Person }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const nameOf = usePersonName();
  const name = nameOf(person);
  const caption =
    person.kind === 'trainer' ? t(`team.members.${person.key}.role`) : t('members.roles.owner');
  const avatar = (
    <View>
      <PersonAvatar person={person} size={AVATAR} />
      <View className="absolute -bottom-xs -end-xs rounded-full border-2 border-surface bg-error p-xs">
        <Icon name="heart" size={9} color={theme['hero-text']} filled />
      </View>
    </View>
  );
  const words = (
    <View className="flex-1">
      <Text className="text-label text-foreground">{name}</Text>
      <Text className="text-caption text-muted">{caption}</Text>
    </View>
  );

  // Members have no profile page in the app, so only a trainer's row opens one.
  if (person.kind !== 'trainer') {
    return (
      <View
        accessible
        accessibilityLabel={`${name}, ${caption}`}
        className="min-h-touch flex-row items-center gap-compact py-sm"
      >
        {avatar}
        {words}
      </View>
    );
  }
  const open = () => {
    router.back();
    router.push(`/members/member/${person.key}`);
  };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('community.open', { name })}
      onPress={open}
      className="min-h-touch flex-row items-center gap-compact py-sm active:opacity-70"
    >
      {avatar}
      {words}
      <Icon name={arrowForward()} size={14} color={theme.muted} />
    </Pressable>
  );
}
