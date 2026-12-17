import { useState } from 'react';
import { ActivityIndicator, Keyboard, Pressable, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ErrorText } from '@/components/ui/error-text';
import { fieldBoxClass, fieldBoxStyle } from '@/components/ui/field-box';
import { Icon } from '@/components/ui/icon';
import { SAVE_PROBLEM_WORDS } from '@/components/ui/save-problem-text';
import { multilineInputText, size, spacing } from '@/constants/theme';
import { useTabBarSpace } from '@/hooks/use-tab-bar-space';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import { cleanComment, COMMENT_MAX, type SendResult, useSendComment } from '@/lib/api/comments';
import { useMe } from '@/lib/person';

import { PersonAvatar } from './person-avatar';

const AVATAR = size.thumb / 2;

/** Your photo, the box, and the send button (only when something is typed). */
export function CommentBox({ postKey }: { postKey: string }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  // On Android the tab bar stays over the sheet, so the box sits above it.
  const tabBar = useTabBarSpace();
  const [text, setText] = useState('');
  const [focused, setFocused] = useState(false);
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<Exclude<SendResult, 'sent'>>();
  const box = { focused };
  const me = useMe();
  const sendComment = useSendComment(postKey);
  const ready = Boolean(cleanComment(text)) && !sending;
  const send = async () => {
    if (!ready) return;
    Keyboard.dismiss();
    setSending(true);
    setProblem(undefined);
    const result = await sendComment(text);
    setSending(false);
    if (result === 'sent') setText('');
    else setProblem(result);
  };

  return (
    <View
      className="border-t border-hairline px-md pt-compact"
      style={{ paddingBottom: Math.max(insets.bottom, spacing.compact) + tabBar }}
    >
      <ErrorText
        text={
          problem
            ? t(problem === 'not-found' ? 'members.post.notFound' : SAVE_PROBLEM_WORDS[problem])
            : undefined
        }
        className="pb-compact"
      />
      <View className="flex-row items-center gap-compact">
        {me ? <PersonAvatar person={me} size={AVATAR} /> : null}
        <TextInput
          testID="comment-input"
          accessibilityLabel={t('comments.placeholder')}
          placeholder={t('comments.placeholder')}
          placeholderTextColor={theme.muted}
          value={text}
          onChangeText={(next) => {
            setText(next);
            setProblem(undefined);
          }}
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
