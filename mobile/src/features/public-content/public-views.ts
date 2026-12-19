import type { ImageContentPosition, ImageSource } from 'expo-image';

import { winFacts, type WinFacts } from '@/features/public-content/win-words';
import { type Language, translate } from '@/i18n';
import {
  trainerPhoto,
  trainerThumb,
  winPhoto,
  winSecondPhoto,
  winThumb,
} from '@/lib/content/photos';
import type {
  Content,
  ContentCountry,
  ContentHorse,
  ContentTrainer,
  ContentWin,
  Grade,
  WinCountry,
} from '@/lib/content/types';

/** A trainer of the Team page, in the words of one language. */
export type PublicTrainer = {
  /** The address of the trainer's page. */
  key: string;
  country: ContentCountry;
  /** A horse's name, shown under the trainer's name. */
  knownFor?: string;
  /** Missing when there is no portrait yet: the screen shows the person's initials instead. */
  photo?: ImageSource;
  thumb?: ImageSource;
  name: string;
  role: string;
  bio?: string;
  horses: { name: string; groupOneWinner: boolean }[];
};

/** A win, in the words of one language, with its facts and photos ready to show. */
export type PublicWin = {
  /** The address of the race report. */
  key: string;
  horse: string;
  /** `YYYY-MM-DD`. */
  isoDate: string;
  country: WinCountry;
  grade?: Grade;
  /** The Team trainers who trained the win; empty when `otherTrainer` names the trainer. */
  trainers: { key: string; name: string }[];
  otherTrainer?: string;
  photo?: ImageSource;
  thumb?: ImageSource;
  /** The race report's own photo, when the win has a second one. */
  newsPhoto?: ImageSource;
  /** The second photo's description, when there is one. */
  newsAlt?: string;
  focus?: ImageContentPosition;
  race: string;
  venue: string;
  category: string;
  alt?: string;
  /** The race report; a few early wins have none. */
  detail?: string;
  facts: WinFacts;
};

const pick = (language: Language, en?: string, ar?: string) => (language === 'ar' ? ar : en);

/** "Vercors (IRE)": the horse's name with the country it was bred in, as the owner's lists write it. */
function horseLabel(horse: ContentHorse): string {
  return horse.bredIn ? `${horse.name} (${horse.bredIn})` : horse.name;
}

function buildTrainer(
  trainer: ContentTrainer,
  horses: Map<string, ContentHorse>,
  groupOne: Set<string>,
  language: Language,
): PublicTrainer {
  return {
    key: trainer.slug,
    country: trainer.country,
    knownFor: trainer.knownFor,
    photo: trainerPhoto(trainer),
    thumb: trainerThumb(trainer),
    name: language === 'ar' ? trainer.fullNameAr : trainer.fullName,
    role: translate(language, 'team.role', {
      country: translate(language, `countries.${trainer.country}`),
    }),
    bio: pick(language, trainer.bioEn, trainer.bioAr),
    horses: trainer.horseIds.flatMap((id) => {
      const horse = horses.get(id);
      return horse ? [{ name: horseLabel(horse), groupOneWinner: groupOne.has(id) }] : [];
    }),
  };
}

function buildWin(
  win: ContentWin,
  horses: Map<string, ContentHorse>,
  trainers: Map<string, ContentTrainer>,
  language: Language,
): PublicWin {
  const second = winSecondPhoto(win);
  return {
    key: win.slug,
    horse: horses.get(win.horseId)?.name ?? '',
    isoDate: win.raceDate,
    country: win.country,
    grade: win.grade,
    trainers: win.trainerIds.flatMap((id) => {
      const trainer = trainers.get(id);
      return trainer
        ? [{ key: trainer.slug, name: language === 'ar' ? trainer.fullNameAr : trainer.fullName }]
        : [];
    }),
    otherTrainer: pick(language, win.otherTrainerEn, win.otherTrainerAr),
    photo: winPhoto(win),
    thumb: winThumb(win),
    newsPhoto: second,
    newsAlt: second ? pick(language, win.newsPhotoAltEn, win.newsPhotoAltAr) : undefined,
    focus: win.photoFocusX === undefined ? undefined : { left: `${win.photoFocusX}%` },
    race: pick(language, win.raceNameEn, win.raceNameAr) ?? '',
    venue: pick(language, win.racecourseEn, win.racecourseAr) ?? '',
    category: pick(language, win.categoryEn, win.categoryAr) ?? '',
    alt: pick(language, win.photoAltEn, win.photoAltAr),
    detail: pick(language, win.reportEn, win.reportAr),
    facts: winFacts(win, language),
  };
}

/** The Team page's trainers and the Wins page's wins, in one language, in the order of our server. */
export function buildPublicViews(content: Content, language: Language) {
  const horses = new Map(content.horses.map((horse) => [horse.id, horse]));
  const rawTrainers = new Map(content.trainers.map((trainer) => [trainer.id, trainer]));
  const groupOne = new Set(
    content.wins.filter((win) => win.grade === 'G1').map((win) => win.horseId),
  );
  return {
    team: content.trainers.map((trainer) => buildTrainer(trainer, horses, groupOne, language)),
    wins: content.wins.map((win) => buildWin(win, horses, rawTrainers, language)),
    facts: content.stableFacts,
  };
}
