import type { StaticImageData } from "next/image";

import champion from "../../public/images/champ.jpg";
import abbayeFinish from "../../public/images/miss-yechance-prix-de-labbaye.jpg";
import racing from "../../public/images/racing.jpg";
import trainer from "../../public/images/trainer.jpg";
import type { AchievementPhoto } from "./achievements";

/** Photos for the wins: real race photos where there are some, stand-ins otherwise. */
export const ACHIEVEMENT_PHOTOS: Record<AchievementPhoto, StaticImageData> = {
  racing,
  stables: trainer,
  winnersCircle: champion,
  abbayeFinish,
};
