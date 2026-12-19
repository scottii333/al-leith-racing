import { Alert, Pressable, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Icon } from '@/components/ui/icon';
import { LogoAvatar } from '@/components/ui/logo-avatar';
import { SAVE_PROBLEM_WORDS } from '@/components/ui/save-problem-text';
import { size } from '@/constants/theme';
import { useOpenScreen } from '@/hooks/use-open-screen';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import {
  type Comment,
  mayEditComment,
  mayRemoveComment,
  useRemoveComment,
} from '@/lib/api/comments';
import { mayReportComment } from '@/features/report/report-target';
import { useSession } from '@/lib/session';
import { timeAgo } from '@/lib/time-ago';

import { showMenu } from './comment-menu';
import { commentOptionsTitle } from './comment-options-title';
import { usePersonName } from './person-avatar';

const AVATAR = size.thumb / 2;
/** A reply's photo is smaller than a comment's, so the answer reads as lower in rank. */
const REPLY_AVATAR = AVATAR * 0.75;

type CommentRowProps = {
  comment: Comment;
  now: number;
  postKey: string;
  /** Called when the writer chooses Edit, so the box below takes the words. */
  onEdit: (comment: Comment) => void;
  /** Called by the Reply link under a comment; a reply has none, because a reply cannot be answered. */
  onReply?: (comment: Comment) => void;
  /** True for a reply: a smaller photo and no Reply link. */
  reply?: boolean;
};

/** One comment or reply: who, how long ago, the words, a Reply link, and a "…" for the writer (Edit, Delete) or the admin (Delete). */
export function CommentRow({ comment, now, postKey, onEdit, onReply, reply }: CommentRowProps) {
  const { t } = useTranslation();
  const nameOf = usePersonName();
  const ago = timeAgo(comment.at, now);
  // Only a comment added while the sheet is open rises in; animating every row would stutter on long threads.
  const isNew = comment.at > now;
  const edited = comment.edited ? `  ${t('comments.edited')}` : '';
  return (
    <Animated.View
      entering={isNew ? FadeInDown.duration(280) : undefined}
      className="flex-row gap-compact"
    >
      <LogoAvatar size={reply ? REPLY_AVATAR : AVATAR} photoUrl={comment.author.photoUrl} />
      <View className="flex-1 gap-hair">
        <Text className="text-caption text-muted">
          <Text className="font-semibold text-foreground">{nameOf(comment.author)}</Text>
          {`  ${t(`comments.time.${ago.unit}`, { count: String(ago.count) })}${edited}`}
        </Text>
        <Text
          selectable
          className={`text-foreground ${reply ? 'text-label font-normal' : 'text-body'}`}
        >
          {comment.text}
        </Text>
        {onReply ? <ReplyLink comment={comment} onReply={onReply} /> : null}
      </View>
      <RowMenu comment={comment} postKey={postKey} onEdit={onEdit} />
    </Animated.View>
  );
}

/** "Reply" under a comment; the words of the comment are in the label so a reader can tell the links apart. */
function ReplyLink({
  comment,
  onReply,
}: {
  comment: Comment;
  onReply: (comment: Comment) => void;
}) {
  const { t } = useTranslation();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t('comments.reply')}: ${comment.text.slice(0, 40)}`}
      onPress={() => onReply(comment)}
      hitSlop={12}
      className="self-start pt-xs active:opacity-70"
    >
      <Text className="text-caption font-semibold text-muted">{t('comments.reply')}</Text>
    </Pressable>
  );
}

/** The "…" and what it offers; nothing for someone who may do none of it with this comment. */
function RowMenu({
  comment,
  postKey,
  onEdit,
}: Pick<CommentRowProps, 'comment' | 'postKey' | 'onEdit'>) {
  const { t } = useTranslation();
  const nameOf = usePersonName();
  const theme = useTheme();
  const session = useSession();
  const openScreen = useOpenScreen();
  const remove = useRemoveComment(postKey);
  const mayEdit = mayEditComment(session, comment);
  const mayRemove = mayRemoveComment(session, comment);
  const mayReport = mayReportComment(session, comment.author.id, comment.author.role);
  if (!mayRemove && !mayReport) return null;

  const confirmDelete = () =>
    Alert.alert(t('comments.deleteTitle'), t('comments.deleteText'), [
      {
        text: t('comments.delete'),
        style: 'destructive',
        onPress: async () => {
          const result = await remove(comment.id);
          if (result !== 'removed')
            Alert.alert(t('comments.cantDelete'), t(SAVE_PROBLEM_WORDS[result]));
        },
      },
      { text: t('comments.cancel'), style: 'cancel' },
    ]);
  const choices = [
    mayEdit && { text: t('comments.edit'), onPress: () => onEdit(comment) },
    mayRemove && { text: t('comments.delete'), onPress: confirmDelete, destructive: true },
    mayReport && {
      text: t('reportSheet.comment'),
      onPress: () => openScreen(`/members/report/${comment.id}?kind=comment`),
    },
  ].filter((choice) => choice !== false);
  const open = () => {
    const title = commentOptionsTitle(mayEdit, nameOf(comment.author));
    showMenu(t(title.key, title.values), choices, t('comments.cancel'));
  };
  return (
    <Pressable
      accessibilityRole="button"
      // The words are part of the label, so a screen reader and a screen test tell the comments apart.
      accessibilityLabel={`${t('comments.options')}: ${comment.text.slice(0, 40)}`}
      onPress={open}
      className="-me-sm min-h-touch min-w-touch items-center justify-start active:opacity-70"
    >
      <Icon name="more" size={18} color={theme.muted} />
    </Pressable>
  );
}
