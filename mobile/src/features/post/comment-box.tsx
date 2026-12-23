import { useRef, useState } from 'react';
import { ActivityIndicator, Keyboard, Pressable, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ErrorText } from '@/components/ui/error-text';
import { fieldBoxStyle } from '@/components/ui/field-box';
import { Icon } from '@/components/ui/icon';
import { LogoAvatar } from '@/components/ui/logo-avatar';
import { SAVE_PROBLEM_WORDS } from '@/components/ui/save-problem-text';
import { multilineInputText, size, spacing } from '@/constants/theme';
import { useInputColors } from '@/hooks/use-input-colors';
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
import { newClientId } from '@/lib/new-id';
import { useMe } from '@/lib/person';

import { EditingBar, ReplyingBar } from './box-bars';

const AVATAR = size.thumb / 2;

/** Your photo, the box, and the send button (only when something is typed). */
type CommentBoxProps = {
  postKey: string;
  /** The comment being changed: its words fill the box and Send saves them instead of adding one. */
  editing?: Comment;
  /** The comment being answered: Send adds a reply to it, and the box says so. */
  replyingTo?: Comment;
  /** Called when the box closes; a kept reply passes the id of the comment it answered. */
  onDone: (repliedTo?: string) => void;
  /** Called after a new comment (not a reply or a change) was saved, so the list can show it. */
  onAdded?: () => void;
};

/**
 * What Send does: save the changed words, or add a comment, or a reply when one is being answered.
 * A new comment keeps one send id until it is kept or its words change, so a retry after a timeout
 * cannot post it twice.
 */
function useSaveComment(postKey: string, editing?: Comment, replyingTo?: Comment) {
  const sendComment = useSendComment(postKey);
  const editComment = useEditComment(postKey);
  const attempt = useRef<{ id: string; text: string; parent?: string }>(undefined);
  return async (text: string): Promise<SendResult> => {
    if (editing) return editComment(editing.id, text);
    const parent = replyingTo?.id;
    const last = attempt.current;
    const now =
      last?.text === text && last.parent === parent ? last : { id: newClientId(), text, parent };
    attempt.current = now;
    const result = await sendComment(text, { parentId: parent, clientId: now.id });
    if (result === 'sent') attempt.current = undefined;
    return result;
  };
}

export function CommentBox({ postKey, editing, replyingTo, onDone, onAdded }: CommentBoxProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  // On Android the tab bar stays over the sheet, so the box sits above it.
  const tabBar = useTabBarSpace();
  // The sheet gives the box a new key for each comment being changed, so its words start here.
  const [text, setText] = useState(editing?.text ?? '');
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<Exclude<SendResult, 'sent'>>();
  const me = useMe();
  const save = useSaveComment(postKey, editing, replyingTo);
  // A second tap can come before the screen redraws, so the state alone does not stop it.
  const busy = useRef(false);
  const ready = Boolean(cleanComment(text)) && !sending;
  const send = async () => {
    if (!ready || busy.current) return;
    busy.current = true;
    Keyboard.dismiss();
    setSending(true);
    setProblem(undefined);
    const result = await save(text).finally(() => {
      busy.current = false;
    });
    setSending(false);
    if (result === 'sent') {
      setText('');
      onDone(replyingTo?.id);
      if (!editing && !replyingTo) onAdded?.();
    } else setProblem(result);
  };

  return (
    <View
      className="border-t border-hairline px-md pt-compact"
      style={{ paddingBottom: Math.max(insets.bottom, spacing.compact) + tabBar }}
    >
      <ErrorText text={problemWords(problem, t)} className="pb-compact" />
      {editing ? <EditingBar onCancel={() => onDone()} /> : null}
      {replyingTo ? <ReplyingBar to={replyingTo} onCancel={() => onDone()} /> : null}
      <View className="flex-row items-center gap-compact">
        {me ? <LogoAvatar size={AVATAR} photoUrl={me.photoUrl} /> : null}
        <CommentField
          autoFocus={editing !== undefined || replyingTo !== undefined}
          value={text}
          onChange={(next) => {
            setText(next);
            setProblem(undefined);
          }}
        />
        <SendButton saving={editing !== undefined} ready={ready} sending={sending} onPress={send} />
      </View>
    </View>
  );
}

type SendButtonProps = { saving: boolean; ready: boolean; sending: boolean; onPress: () => void };

/** The round arrow: it says Save while the words of a comment are changed, and spins while sending. */
function SendButton({ saving, ready, sending, onPress }: SendButtonProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={saving ? t('comments.save') : t('comments.send')}
      accessibilityState={{ disabled: !ready, busy: sending }}
      disabled={!ready}
      onPress={onPress}
      className={`-ms-xs min-h-touch min-w-touch items-center justify-center rounded-full bg-primary ${ready ? 'opacity-100 active:opacity-70' : 'opacity-40'}`}
    >
      {sending ? (
        <ActivityIndicator color={theme['on-primary']} />
      ) : (
        <Icon name="arrow-up" size={20} color={theme['on-primary']} />
      )}
    </Pressable>
  );
}

type CommentFieldProps = { value: string; onChange: (next: string) => void; autoFocus: boolean };

/** The pill the words are written in (50 high, as on the canvas). Changing a comment opens the keyboard with the cursor at the end. */
function CommentField({ value, onChange, autoFocus }: CommentFieldProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const inputColors = useInputColors();
  const [focused, setFocused] = useState(false);
  const edge = focused ? 'border-primary' : 'border-field-edge';
  return (
    // Android drops a text input's own padding when its edge changes on focus, so the box is a view around it.
    <View
      className={`flex-1 rounded-pill border bg-field px-md ${edge}`}
      style={fieldBoxStyle({ focused }, theme)}
    >
      <TextInput
        testID="comment-input"
        accessibilityLabel={t('comments.placeholder')}
        placeholder={t('comments.placeholder')}
        {...inputColors}
        value={value}
        onChangeText={onChange}
        maxLength={COMMENT_MAX}
        multiline
        autoFocus={autoFocus}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        className="py-compact text-body text-foreground"
        style={multilineInputText}
      />
    </View>
  );
}

type Translate = ReturnType<typeof useTranslation>['t'];

/** The words for why a comment was not kept, or nothing when there is no problem. */
function problemWords(problem: Exclude<SendResult, 'sent'> | undefined, t: Translate) {
  if (!problem) return undefined;
  return t(problem === 'not-found' ? 'members.post.notFound' : SAVE_PROBLEM_WORDS[problem]);
}
