import type { ImageContentPosition, ImageSource } from 'expo-image';

import type { TeamKey } from '@/lib/data/team';
import { WINS_2025 } from '@/lib/data/wins-2025';
import { WINS_2026 } from '@/lib/data/wins-2026';

/**
 * Every win confirmed in public race records, oldest first, as on the website
 * (client/src/lib/achievements.ts); later from our server. The words for each win are in
 * src/messages under `wins.<key>`.
 */
export type WinKey =
  | 'yechanceCatterick'
  | 'rakaan'
  | 'antrimNewcastle'
  | 'alLaith'
  | 'alLaithAlAin'
  | 'yechanceDubai'
  | 'antrim'
  | 'vercors'
  | 'thunder'
  | 'yechanceYork'
  | 'buraak'
  | 'yechanceNewbury'
  | 'laithStrasbourg'
  | 'yechance'
  | 'spareo'
  | 'karama'
  | 'majd'
  | 'mossoul'
  | 'ezz'
  | 'warrior'
  | 'shadow'
  | 'alLaith2026';

export type Grade = 'G1' | 'G2' | 'G3';
export type WinCountry = 'uae' | 'uk' | 'france' | 'morocco';

export type Win = {
  key: WinKey;
  /** Horse names are proper nouns, so they are not translated. */
  horse: string;
  /** "YYYY-MM-DD". */
  isoDate: string;
  country: WinCountry;
  /** Group race level, when the win was a Group race. */
  grade?: Grade;
  /**
   * Trainers in the Team list. Empty when the trainer is not on the team: then
   * `wins.<key>.facts.trainer` holds the name.
   */
  trainers: readonly TeamKey[];
  photo: ImageSource;
  /** A small copy of the photo for list rows (scripts/make-thumbnails.mjs). */
  thumb: ImageSource;
  /** A different photo for the race report, when the website uses one. */
  newsPhoto?: ImageSource;
  /** Where to centre the photo when it is cropped, so the horse stays in view. */
  focus?: ImageContentPosition;
};

export const WINS: readonly Win[] = [...WINS_2025, ...WINS_2026];
