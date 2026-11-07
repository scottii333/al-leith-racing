import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { FlatList, Pressable, Text, View } from 'react-native';

import { arrowForward } from '@/components/ui/arrow-icons';
import { size } from '@/constants/theme';
import { TrainerPhoto } from '@/features/team/trainer-photo';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import { getMember, type TeamKey } from '@/lib/data/team';

import { SheetTitle } from './comments-sheet';
import { usePostReactions } from './post-reactions';

const AVATAR = size.avatar;

/** Who liked a post, in a sheet. Tapping a person closes the sheet and opens their profile. */
export function LikesSheet({ postKey }: { postKey: string | undefined }) {
  const { t } = useTranslation();
  const { likers } = usePostReactions(postKey ?? '');

  return (
    <View className="flex-1 bg-surface">
      <FlatList
        // A sheet has no notch to avoid, so the list starts right under the title.
        contentInsetAdjustmentBehavior="never"
        className="flex-1"
        ListHeaderComponent={<SheetTitle title={t('likes.title')} />}
        stickyHeaderIndices={[0]}
        data={likers}
        keyExtractor={(key) => key}
        renderItem={({ item }) => <LikerRow personKey={item} />}
        contentContainerClassName="px-md pb-sm"
        ListEmptyComponent={
          <Text className="pt-lg text-center text-body text-muted">{t('likes.empty')}</Text>
        }
      />
    </View>
  );
}

function LikerRow({ personKey }: { personKey: TeamKey }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const member = getMember(personKey);
  const name = t(`team.members.${personKey}.name`);
  const open = () => {
    router.back();
    router.push(`/members/member/${personKey}`);
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('community.open', { name })}
      onPress={open}
      className="min-h-touch flex-row items-center gap-compact py-sm active:opacity-70"
    >
      {member ? (
        <View>
          <TrainerPhoto member={member} size={AVATAR} corner={AVATAR / 2} />
          <View className="absolute -bottom-xs -end-xs rounded-full border-2 border-surface bg-error p-xs">
            <SymbolView
              name={{ ios: 'heart.fill', android: 'favorite' }}
              size={9}
              tintColor={theme['hero-text']}
            />
          </View>
        </View>
      ) : null}
      <View className="flex-1">
        <Text className="text-label text-foreground">{name}</Text>
        <Text className="text-caption text-muted">{t(`team.members.${personKey}.role`)}</Text>
      </View>
      <SymbolView name={arrowForward()} size={14} weight="semibold" tintColor={theme.muted} />
    </Pressable>
  );
}
