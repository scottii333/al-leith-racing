import { useState } from 'react';
import { ActivityIndicator, Keyboard, Pressable, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ErrorText } from '@/components/ui/error-text';
import { fieldBoxClass, fieldBoxStyle } from '@/components/ui/field-box';
import { Icon } from '@/components/ui/icon';
import { SAVE_PROBLEM_WORDS } from '@/components/ui/save-problem-text';
import { multilineInputText, size, spacing } from '@/constants/theme';
import { useTabBarSpace } from '@/hooks/use-tab-bar-space';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import {
  cleanComment,
  type Comment,
  COMMENT_MAX,
  type SendResult,
  useEditComment,
  useSendComment,
} from '@/lib/api/comments';
import { useMe } from '@/lib/person';

import { PersonAvatar } from './person-avatar';

const AVATAR = size.thumb / 2;

/** Your photo, the box, and the send button (only when something is typed). */
type CommentBoxProps = {
  postKey: string;
  /** The comment being changed: its words fill the box and Send saves them instead of adding one. */
  editing?: Comment;
  onDone: () => void;
};

export function CommentBox({ postKey, editing, onDone }: CommentBoxProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  // On Android the tab bar stays over the sheet, so the box sits above it.
  const tabBar = useTabBarSpace();
  // The sheet gives the box a new key for each comment being changed, so its words start here.
  const [text, setText] = useState(editing?.text ?? '');
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<Exclude<SendResult, 'sent'>>();
  const me = useMe();
  const sendComment = useSendComment(postKey);
  const editComment = useEditComment(postKey);
  const ready = Boolean(cleanComment(text)) && !sending;
  const send = async () => {
    if (!ready) return;
    Keyboard.dismiss();
    setSending(true);
    setProblem(undefined);
    const result = editing ? await editComment(editing.id, text) : await sendComment(text);
    setSending(false);
    if (result === 'sent') {
      setText('');
      onDone();
    } else setProblem(result);
  };

  return (
    <View
      className="border-t border-hairline px-md pt-compact"
      style={{ paddingBottom: Math.max(insets.bottom, spacing.compact) + tabBar }}
    >
      <ErrorText text={problemWords(problem, t)} className="pb-compact" />
      {editing ? (
        <EditingBar
          onCancel={() => {
            setText('');
            onDone();
          }}
        />
      ) : null}
      <View className="flex-row items-center gap-compact">
        {me ? <PersonAvatar person={me} size={AVATAR} /> : null}
        <CommentField
          autoFocus={editing !== undefined}
          value={text}
          onChange={(next) => {
            setText(next);
            setProblem(undefined);
          }}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={editing ? t('comments.save') : t('comments.send')}
          accessibilityState={{ disabled: !ready, busy: sending }}
          disabled={!ready}
          onPress={send}
          className={`min-h-touch min-w-touch items-center justify-center rounded-full bg-primary ${ready ? 'opacity-100 active:opacity-70' : 'opacity-40'}`}
        >
          {sending ? (
            <ActivityIndicator color={theme['on-primary']} />
          ) : (
            <Icon name="arrow-up" size={18} color={theme['on-primary']} />
          )}
        </Pressable>
      </View>
    </View>
  );
}

/** "Editing your comment" with a Cancel, above the box while the words of a comment are being changed. */
function EditingBar({ onCancel }: { onCancel: () => void }) {
  const { t } = useTranslation();
  return (
    <View className="flex-row items-center justify-between pb-compact">
      <Text className="text-caption text-muted">{t('comments.editing')}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('comments.cancel')}
        onPress={onCancel}
        className="min-h-touch justify-center active:opacity-70"
      >
        <Text className="text-label text-primary">{t('comments.cancel')}</Text>
      </Pressable>
    </View>
  );
}

type CommentFieldProps = { value: string; onChange: (next: string) => void; autoFocus: boolean };

/** The box the words are written in. Changing a comment opens the keyboard with the cursor at the end. */
function CommentField({ value, onChange, autoFocus }: CommentFieldProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  const box = { focused };
  return (
    <TextInput
      testID="comment-input"
      accessibilityLabel={t('comments.placeholder')}
      placeholder={t('comments.placeholder')}
      placeholderTextColor={theme.muted}
      value={value}
      onChangeText={onChange}
      maxLength={COMMENT_MAX}
      multiline
      autoFocus={autoFocus}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      className={`flex-1 py-compact text-body text-foreground ${fieldBoxClass(box)}`}
      style={[multilineInputText, fieldBoxStyle(box, theme)]}
    />
  );
}

type Translate = ReturnType<typeof useTranslation>['t'];

/** The words for why a comment was not kept, or nothing when there is no problem. */
function problemWords(problem: Exclude<SendResult, 'sent'> | undefined, t: Translate) {
  if (!problem) return undefined;
  return t(problem === 'not-found' ? 'members.post.notFound' : SAVE_PROBLEM_WORDS[problem]);
}
