import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { size, spacing } from '@/constants/theme';
import { TrainerPhoto } from '@/features/team/trainer-photo';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import { SAMPLE_SIGNED_IN } from '@/lib/data/community';
import { getMember } from '@/lib/data/team';
import { timeAgo } from '@/lib/time-ago';

import { addComment, COMMENT_MAX, type PostComment, usePostReactions } from './post-reactions';

const AVATAR = size.thumb / 2;

/** A post's comments in a sheet: the list, and a box at the bottom to write one. */
export function CommentsSheet({ postKey }: { postKey: string | undefined }) {
  const { t } = useTranslation();
  const key = postKey ?? '';
  const { comments } = usePostReactions(key);
  // "How long ago" is measured from when the sheet opened; a comment added since reads "now".
  const [openedAt] = useState(() => Date.now());

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-surface"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <FlatList
        // In an iPhone sheet the list fills the sheet from the top, so the title is part of the list.
        contentInsetAdjustmentBehavior="never"
        className="flex-1"
        ListHeaderComponent={
          <SheetTitle title={t('comments.title')} note={t('comments.notSaved')} />
        }
        stickyHeaderIndices={[0]}
        data={comments}
        keyExtractor={(comment) => comment.id}
        renderItem={({ item }) => <CommentRow comment={item} now={openedAt} />}
        contentContainerClassName="gap-lg px-md pb-md"
        ListEmptyComponent={
          <Text className="pt-lg text-center text-body text-muted">{t('comments.empty')}</Text>
        }
        keyboardShouldPersistTaps="handled"
      />
      <CommentBox postKey={key} />
    </KeyboardAvoidingView>
  );
}

/** The sheet's title, with a short note under it. Also used by the Likes sheet. */
export function SheetTitle({ title, note }: { title: string; note?: string }) {
  return (
    <View className="-mx-md items-center gap-xs border-b border-hairline bg-surface px-md pb-compact pt-lg">
      <Text accessibilityRole="header" className="text-label font-semibold text-foreground">
        {title}
      </Text>
      {note ? <Text className="text-caption text-muted">{note}</Text> : null}
    </View>
  );
}

function CommentRow({ comment, now }: { comment: PostComment; now: number }) {
  const { t } = useTranslation();
  const author = getMember(comment.author);
  const ago = timeAgo(comment.at, now);
  return (
    // Each comment rises gently into place as the sheet opens or when it is added.
    <Animated.View entering={FadeInDown.duration(280)} className="flex-row gap-compact">
      {author ? <TrainerPhoto member={author} size={AVATAR} corner={AVATAR / 2} /> : null}
      <View className="flex-1 gap-hair">
        <Text className="text-caption text-muted">
          <Text className="font-semibold text-foreground">
            {t(`team.members.${comment.author}.name`)}
          </Text>
          {`  ${t(`comments.time.${ago.unit}`, { count: String(ago.count) })}`}
        </Text>
        <Text className="text-body text-foreground">{comment.text}</Text>
      </View>
    </Animated.View>
  );
}

/** Your photo, the box, and the send button (only when something is typed). */
function CommentBox({ postKey }: { postKey: string }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [text, setText] = useState('');
  const me = getMember(SAMPLE_SIGNED_IN);
  const name = t(`team.members.${SAMPLE_SIGNED_IN}.name`);
  const send = () => {
    if (addComment(postKey, SAMPLE_SIGNED_IN, text)) setText('');
  };

  return (
    <View
      className="flex-row items-center gap-compact border-t border-hairline px-md pt-compact"
      style={{ paddingBottom: Math.max(insets.bottom, spacing.compact) }}
    >
      {me ? <TrainerPhoto member={me} size={AVATAR} corner={AVATAR / 2} /> : null}
      <TextInput
        accessibilityLabel={t('comments.placeholder', { name })}
        placeholder={t('comments.placeholder', { name })}
        placeholderTextColor={theme.muted}
        value={text}
        onChangeText={setText}
        maxLength={COMMENT_MAX}
        multiline
        className="min-h-touch flex-1 rounded-card border border-hairline bg-background px-md py-sm text-body text-foreground"
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('comments.send')}
        accessibilityState={{ disabled: !text.trim() }}
        disabled={!text.trim()}
        onPress={send}
        className={`min-h-touch min-w-touch items-center justify-center rounded-full bg-primary ${text.trim() ? 'opacity-100' : 'opacity-40'}`}
      >
        <SymbolView
          name={{ ios: 'arrow.up', android: 'arrow_upward' }}
          size={18}
          weight="bold"
          tintColor={theme['on-primary']}
        />
      </Pressable>
    </View>
  );
}
