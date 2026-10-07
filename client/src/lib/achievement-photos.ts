import type { StaticImageData } from "next/image";

import abbayePresentation from "../../public/images/wins/miss-yechance-prix-de-labbaye-presentation.jpg";
import thunderJebelAli from "../../public/images/wins/al-leith-thunder-jebel-ali.jpeg";
import vercorsMeydan from "../../public/images/wins/vercors-meydan.jpeg";
import alLaithAbuDhabi from "../../public/images/wins/al-laith-uae-president-cup.jpeg";
import antrimMeydan from "../../public/images/wins/antrim-meydan.jpg";
import yechanceDpWorld from "../../public/images/wins/miss-yechance-dp-world-express.jpg";
import alLaithAlAin from "../../public/images/wins/al-laith-al-ain.jpg";
import antrimNewcastle from "../../public/images/wins/antrim-newcastle.jpg";
import yechanceCatterick from "../../public/images/wins/miss-yechance-catterick.jpg";
import yechanceYork from "../../public/images/wins/miss-yechance-york.jpg";
import yechanceReturn from "../../public/images/wins/miss-yechance-prix-de-labbaye-return.jpg";
import buraakAnfa from "../../public/images/wins/buraak-casablanca-anfa.jpg";
import type { AchievementPhoto } from "./achievements";

/** The owner's photo for each win (files in `public/images/wins/`). */
export const ACHIEVEMENT_PHOTOS: Record<AchievementPhoto, StaticImageData> = {
  abbayePresentation,
  yechanceReturn,
  thunderJebelAli,
  vercorsMeydan,
  alLaithAbuDhabi,
  yechanceYork,
  antrimMeydan,
  yechanceDpWorld,
  alLaithAlAin,
  antrimNewcastle,
  yechanceCatterick,
  buraakAnfa,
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
  thunderJebelAli: "40% 50%",
};
