import type { StaticImageData } from "next/image";

import abbayePresentation from "../../public/images/wins/miss-yechance-prix-de-labbaye-presentation.jpg";
import thunderJebelAli from "../../public/images/wins/al-leith-thunder-jebel-ali.jpeg";
import vercorsMeydan from "../../public/images/wins/vercors-meydan.jpeg";
import alLaithAbuDhabi from "../../public/images/wins/al-laith-uae-president-cup.jpeg";
import yechanceDpWorld from "../../public/images/wins/miss-yechance-dp-world-express.jpg";
import alLaithAlAin from "../../public/images/wins/al-laith-al-ain.jpg";
import antrimNightRace from "../../public/images/wins/antrim-meydan-night-race.jpeg";
import yechanceCatterick from "../../public/images/wins/miss-yechance-catterick.jpg";
import rakaanJebelAli from "../../public/images/wins/rakaan-jebel-ali.jpeg";
import yechanceYork from "../../public/images/wins/miss-yechance-york.jpg";
import yechanceReturn from "../../public/images/wins/miss-yechance-prix-de-labbaye-return.jpg";
import buraakAnfa from "../../public/images/wins/buraak-casablanca-anfa.jpg";
import laithStrasbourg from "../../public/images/wins/laith-strasbourg.jpeg";
import spareoToulouse from "../../public/images/wins/spareo-toulouse.jpg";
import spareoPresentation from "../../public/images/wins/spareo-prix-mushrae-presentation.jpg";
import karamaMarseille from "../../public/images/wins/karama-al-leith-marseille.jpg";
import karamaParade from "../../public/images/wins/karama-al-leith-marseille-parade.jpg";
import majdMeydan from "../../public/images/wins/majd-al-leith-meydan.jpg";
import majdTimingBoard from "../../public/images/wins/majd-al-leith-meydan-timing-board.jpg";
import mossoulAbuDhabi from "../../public/images/wins/mossoul-abu-dhabi.jpg";
import ezzSouthwell from "../../public/images/wins/ezz-al-leith-southwell.jpg";
import warriorJebelAli from "../../public/images/wins/al-leith-warrior-jebel-ali.jpg";
import shadowMeydan from "../../public/images/wins/al-leith-shadow-meydan.jpg";
import alLaithBreedersCup from "../../public/images/wins/al-laith-uae-breeders-cup-2026.jpg";
import ezzChelmsford from "../../public/images/wins/ezz-al-leith-chelmsford.jpg";
import type { AchievementPhoto } from "./achievements";

/** The owner's photo for each win (files in `public/images/wins/`). Both of Antrim's wins show the same photo. */
export const ACHIEVEMENT_PHOTOS: Record<AchievementPhoto, StaticImageData> = {
  abbayePresentation,
  yechanceReturn,
  thunderJebelAli,
  vercorsMeydan,
  alLaithAbuDhabi,
  yechanceYork,
  antrimMeydan: antrimNightRace,
  yechanceDpWorld,
  alLaithAlAin,
  antrimNewcastle: antrimNightRace,
  yechanceCatterick,
  rakaanJebelAli,
  buraakAnfa,
  laithStrasbourg,
  spareoToulouse,
  spareoPresentation,
  karamaMarseille,
  karamaParade,
  majdMeydan,
  majdTimingBoard,
  mossoulAbuDhabi,
  ezzSouthwell,
  warriorJebelAli,
  shadowMeydan,
  alLaithBreedersCup,
  ezzChelmsford,
};

/**
 * Where to centre a photo when it is cropped to a tall frame (the homepage
 * Featured Wins photo is 4:5), so the horse stays in view. Photos not listed
 * are centred.
 */
export const ACHIEVEMENT_PHOTO_FOCUS: Partial<
  Record<AchievementPhoto, string>
> = {
  abbayePresentation: "100% 50%",
  alLaithAlAin: "12% 50%",
  alLaithAbuDhabi: "45% 50%",
  buraakAnfa: "60% 50%",
  karamaMarseille: "60% 50%",
  laithStrasbourg: "40% 50%",
  majdMeydan: "90% 50%",
  mossoulAbuDhabi: "45% 50%",
  ezzSouthwell: "45% 50%",
  warriorJebelAli: "40% 50%",
  shadowMeydan: "68% 50%",
  alLaithBreedersCup: "53% 50%",
  ezzChelmsford: "70% 50%",
  spareoToulouse: "25% 50%",
  thunderJebelAli: "40% 50%",
};
