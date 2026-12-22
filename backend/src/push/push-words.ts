export const PUSH_TITLE = 'Al Leith Racing';

// One short, general sentence per kind: a lock screen can be seen by anyone, so no names and never a comment's own words.
const WORDS = {
  newPost: {
    en: 'New update from the stable.',
    ar: 'تحديث جديد من الإسطبل.',
  },
  postLiked: {
    en: 'Someone liked your update.',
    ar: 'أعجب أحدهم بتحديثك.',
  },
  newComment: {
    en: 'New comment on your update.',
    ar: 'تعليق جديد على تحديثك.',
  },
  newReply: {
    en: 'New reply in the comments.',
    ar: 'رد جديد في التعليقات.',
  },
  horseAdded: {
    en: 'A new horse was added.',
    ar: 'تمت إضافة حصان جديد.',
  },
  newWin: {
    en: 'A new win was added.',
    ar: 'تمت إضافة فوز جديد.',
  },
  raceDay: {
    en: 'A new race day was added.',
    ar: 'تمت إضافة يوم سباق جديد.',
  },
  raceAdded: {
    en: 'A new race was added.',
    ar: 'تمت إضافة سباق جديد.',
  },
  newReport: {
    en: 'A new report needs review.',
    ar: 'هناك بلاغ جديد بحاجة إلى مراجعة.',
  },
} as const;

export const PUSH_KINDS = Object.keys(WORDS) as PushKind[];
export type PushKind = keyof typeof WORDS;

const isKind = (kind: string): kind is PushKind => kind in WORDS;

// A kind we have no words for sends nothing, rather than a wrong sentence.
export function pushWords(kind: string, language: string) {
  if (!isKind(kind)) return undefined;
  return {
    title: PUSH_TITLE,
    body: language === 'ar' ? WORDS[kind].ar : WORDS[kind].en,
  };
}
