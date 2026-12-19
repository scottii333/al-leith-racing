import { pluralForm } from '@/features/races/race-text';
import type { Language, MessageKey } from '@/i18n';

/** The words of the link under a comment's replies: "View 3 replies" while shut, "Hide replies" while open. */
export function repliesToggleWords(count: number, open: boolean, language: Language) {
  if (open) return { key: 'comments.hideReplies' as MessageKey, values: undefined };
  return {
    key: `comments.viewReplies.${pluralForm(count, language)}` as MessageKey,
    values: { count: String(count) },
  };
}

/** The comments whose replies are showing, after one is opened or shut. */
export function toggleOpened(opened: readonly string[], id: string): string[] {
  return opened.includes(id) ? opened.filter((one) => one !== id) : [...opened, id];
}

/** The comments whose replies are showing once `id` is opened: a just-sent reply must be seen. */
export function withOpened(opened: readonly string[], id: string): string[] {
  return opened.includes(id) ? [...opened] : [...opened, id];
}

/** Whether a comment shows its replies: only a comment that has some, and was opened. */
export function showsReplies(opened: readonly string[], id: string, replyCount: number): boolean {
  return replyCount > 0 && opened.includes(id);
}

/** A new key for each thing the box does, so its words start fresh for each comment changed or answered. */
export function boxKey(editing?: { id: string }, replyingTo?: { id: string }): string {
  if (editing) return `edit-${editing.id}`;
  return replyingTo ? `reply-${replyingTo.id}` : 'new';
}
