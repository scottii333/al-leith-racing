import type { MessageKey } from '@/i18n';

/** The title of a comment's "…" menu: "Your comment" for the writer, "Comment by {name}" for anyone else's. */
export function commentOptionsTitle(own: boolean, name: string) {
  const key: MessageKey = own ? 'comments.optionsTitle' : 'reportSheet.commentBy';
  return { key, values: own ? undefined : { name } };
}
