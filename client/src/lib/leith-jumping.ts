import type { StaticImageData } from "next/image";

import akarem from "../../public/leith-jumping/akarem.jpg";
import butterfly from "../../public/leith-jumping/butterfly.jpg";
import crestBanner from "../../public/leith-jumping/crest-banner.jpg";
import crowd from "../../public/leith-jumping/crowd.jpg";
import headOn from "../../public/leith-jumping/head-on.jpg";
import libyanCrest from "../../public/leith-jumping/libyan-crest.jpg";
import turning from "../../public/leith-jumping/turning.jpg";
import yellowOxer from "../../public/leith-jumping/yellow-oxer.jpg";

/**
 * The owner's show-jumping photographs. The words for each (what it shows)
 * are in `messages/*.json` under `leithJumpingPage.photos.<key>`; the same
 * three first ones are the slides on the homepage.
 */
export const JUMPING_PHOTOS = [
  { key: "libyanCrest", image: libyanCrest },
  { key: "headOn", image: headOn },
  { key: "crestBanner", image: crestBanner },
  { key: "butterfly", image: butterfly },
  { key: "akarem", image: akarem },
  { key: "yellowOxer", image: yellowOxer },
  { key: "turning", image: turning },
  { key: "crowd", image: crowd },
] as const satisfies readonly { key: string; image: StaticImageData }[];

export type JumpingPhotoKey = (typeof JUMPING_PHOTOS)[number]["key"];
