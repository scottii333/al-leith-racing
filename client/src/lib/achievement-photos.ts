import type { StaticImageData } from "next/image";

import champion from "../../public/images/champ.jpg";
import abbayePresentation from "../../public/images/miss-yechance-prix-de-labbaye-presentation.jpg";
import thunderJebelAli from "../../public/images/al-leith-thunder-jebel-ali.jpeg";
import vercorsMeydan from "../../public/images/vercors-meydan.jpeg";
import alLaithAbuDhabi from "../../public/images/al-laith-uae-president-cup.jpeg";
import antrimMeydan from "../../public/images/antrim-meydan.jpg";
import yechanceDpWorld from "../../public/images/miss-yechance-dp-world-express.jpg";
import alLaithAlAin from "../../public/images/al-laith-al-ain.jpg";
import antrimNewcastle from "../../public/images/antrim-newcastle.jpg";
import yechanceCatterick from "../../public/images/miss-yechance-catterick.jpg";
import yechanceYork from "../../public/images/miss-yechance-york.jpg";
import yechanceReturn from "../../public/images/miss-yechance-prix-de-labbaye-return.jpg";
import racing from "../../public/images/racing.jpg";
import trainer from "../../public/images/trainer.jpg";
import buraakAnfa from "../../public/images/buraak-casablanca-anfa.jpg";
import type { AchievementPhoto } from "./achievements";

/** Photos for the wins: real race photos where there are some, stand-ins otherwise. */
export const ACHIEVEMENT_PHOTOS: Record<AchievementPhoto, StaticImageData> = {
  racing,
  stables: trainer,
  winnersCircle: champion,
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
