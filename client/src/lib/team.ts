import type { StaticImageData } from "next/image";

import bernardPortrait from "../../public/member/mme-j-f-bernard.jpg";
import bietoliniPortrait from "../../public/member/gianluca-bietolini.jpg";
import burkePortrait from "../../public/member/karl-burke.jpg";
import cintraPortrait from "../../public/member/antonio-cintra.jpg";
import declerckPortrait from "../../public/member/audrey-de-clerck.jpg";
import demeaultePortrait from "../../public/member/xavier-thomas-demeaulte.jpg";
import fourcyPortrait from "../../public/member/thomas-fourcy.jpg";
import hadhramiPortrait from "../../public/member/ibrahim-al-hadhrami.jpg";
import harmashPortrait from "../../public/member/ahmad-bin-harmash.jpg";
import monfortPortrait from "../../public/member/francois-monfort.jpg";
import olascoagaPortrait from "../../public/member/julio-olascoaga.jpg";
import reynierPortrait from "../../public/member/jerome-reynier.jpg";
import watrigantPortrait from "../../public/member/damien-de-watrigant.jpg";
import watsonPortrait from "../../public/member/doug-watson.jpg";

/** Team members in the order the homepage row shows them (keys of `team.members`). */
export const TEAM_KEYS = [
  "burke",
  "cintra",
  "olascoaga",
  "watson",
  "harmash",
  "hadhrami",
  "mehairbi",
  "watrigant",
  "monfort",
  "reynier",
  "fourcy",
  "demeaulte",
  "bietolini",
  "bernard",
  "declerck",
  "mohamed",
] as const;

export type TeamKey = (typeof TEAM_KEYS)[number];

/** Portraits; a member without one shows initials instead. */
export const TEAM_PHOTOS: Partial<Record<TeamKey, StaticImageData>> = {
  burke: burkePortrait,
  cintra: cintraPortrait,
  olascoaga: olascoagaPortrait,
  watson: watsonPortrait,
  harmash: harmashPortrait,
  hadhrami: hadhramiPortrait,
  watrigant: watrigantPortrait,
  monfort: monfortPortrait,
  reynier: reynierPortrait,
  fourcy: fourcyPortrait,
  demeaulte: demeaultePortrait,
  bietolini: bietoliniPortrait,
  bernard: bernardPortrait,
  declerck: declerckPortrait,
};
