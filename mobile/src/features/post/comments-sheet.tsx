import { useState } from 'react';
import { FlatList, Keyboard, Pressable, Text, TextInput, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { fieldBoxClass, fieldBoxStyle } from '@/components/ui/field-box';
import { Icon } from '@/components/ui/icon';
import { multilineInputText, size, spacing } from '@/constants/theme';
import { useSheetTop } from '@/hooks/use-sheet-top';
import { useTabBarSpace } from '@/hooks/use-tab-bar-space';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import { useMe } from '@/lib/person';
import { timeAgo } from '@/lib/time-ago';

import { SheetNotLoaded, useSheetPost } from './sheet-post';
import { PersonAvatar, usePersonName } from './person-avatar';
import { addComment, COMMENT_MAX, type PostComment, usePostReactions } from './post-reactions';

const AVATAR = size.thumb / 2;

/** A post's comments in a sheet: the list, and a box at the bottom to write one. */
export function CommentsSheet({ postKey }: { postKey: string | undefined }) {
  const { t } = useTranslation();
  const theme = useTheme();
  // A link to an update this person may not see opens a sheet with no box to write in.
  const sheet = useSheetPost(postKey);
  const key = sheet.post?.key ?? '';
  const { comments } = usePostReactions(key);
  // "How long ago" is measured from when the sheet opened; a comment added since reads "now".
  const [openedAt] = useState(() => Date.now());

  return (
    // The sheet starts below the top of the screen, so the lift is measured from the real place on screen.
    <KeyboardAvoidingView
      behavior="padding"
      automaticOffset
      style={{ flex: 1, backgroundColor: theme.surface }}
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
          key ? (
            <Text className="pt-lg text-center text-body text-muted">{t('comments.empty')}</Text>
          ) : (
            <SheetNotLoaded sheet={sheet} />
          )
        }
        keyboardShouldPersistTaps="handled"
      />
      {key ? <CommentBox postKey={key} /> : null}
    </KeyboardAvoidingView>
  );
}

/** The sheet's title, with a short note under it. Also used by the Likes sheet. */
export function SheetTitle({ title, note }: { title: string; note?: string }) {
  const top = useSheetTop(spacing.lg);
  return (
    <View
      className="-mx-md items-center gap-xs border-b border-hairline bg-surface px-md pb-compact pt-lg"
      style={top}
    >
      <Text accessibilityRole="header" className="text-label font-semibold text-foreground">
        {title}
      </Text>
      {note ? <Text className="text-caption text-muted">{note}</Text> : null}
    </View>
  );
}

function CommentRow({ comment, now }: { comment: PostComment; now: number }) {
  const { t } = useTranslation();
  const nameOf = usePersonName();
  const ago = timeAgo(comment.at, now);
  // Only a comment added while the sheet is open rises in; animating every row would stutter on long threads.
  const isNew = comment.at > now;
  return (
    <Animated.View
      entering={isNew ? FadeInDown.duration(280) : undefined}
      className="flex-row gap-compact"
    >
      <PersonAvatar person={comment.author} size={AVATAR} />
      <View className="flex-1 gap-hair">
        <Text className="text-caption text-muted">
          <Text className="font-semibold text-foreground">{nameOf(comment.author)}</Text>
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
  // On Android the tab bar stays over the sheet, so the box sits above it.
  const tabBar = useTabBarSpace();
  const [text, setText] = useState('');
  const [focused, setFocused] = useState(false);
  const box = { focused };
  const me = useMe();
  const send = () => {
    Keyboard.dismiss();
    if (me && addComment(postKey, me, text)) setText('');
  };

  return (
    <View
      className="flex-row items-center gap-compact border-t border-hairline px-md pt-compact"
      style={{ paddingBottom: Math.max(insets.bottom, spacing.compact) + tabBar }}
    >
      {me ? <PersonAvatar person={me} size={AVATAR} /> : null}
      <TextInput
        testID="comment-input"
        accessibilityLabel={t('comments.placeholder')}
        placeholder={t('comments.placeholder')}
        placeholderTextColor={theme.muted}
        value={text}
        onChangeText={setText}
        maxLength={COMMENT_MAX}
        multiline
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        className={`flex-1 py-compact text-body text-foreground ${fieldBoxClass(box)}`}
        style={[multilineInputText, fieldBoxStyle(box, theme)]}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('comments.send')}
        accessibilityState={{ disabled: !text.trim() }}
        disabled={!text.trim()}
        onPress={send}
        className={`min-h-touch min-w-touch items-center justify-center rounded-full bg-primary ${text.trim() ? 'opacity-100 active:opacity-70' : 'opacity-40'}`}
      >
        <Icon name="arrow-up" size={18} color={theme['on-primary']} />
      </Pressable>
    </View>
  );
}
