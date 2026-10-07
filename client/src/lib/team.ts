import type { StaticImageData } from "next/image";

import bernardPortrait from "../../public/images/team/mme-j-f-bernard.jpg";
import bietoliniPortrait from "../../public/images/team/gianluca-bietolini.jpg";
import burkePortrait from "../../public/images/team/karl-burke.jpg";
import cintraPortrait from "../../public/images/team/antonio-cintra.jpg";
import declerckPortrait from "../../public/images/team/audrey-de-clerck.jpg";
import demeaultePortrait from "../../public/images/team/xavier-thomas-demeaulte.jpg";
import fourcyPortrait from "../../public/images/team/thomas-fourcy.jpg";
import hadhramiPortrait from "../../public/images/team/ibrahim-al-hadhrami.jpg";
import harmashPortrait from "../../public/images/team/ahmad-bin-harmash.jpg";
import monfortPortrait from "../../public/images/team/francois-monfort.jpg";
import olascoagaPortrait from "../../public/images/team/julio-olascoaga.jpg";
import reynierPortrait from "../../public/images/team/jerome-reynier.jpg";
import watrigantPortrait from "../../public/images/team/damien-de-watrigant.jpg";
import watsonPortrait from "../../public/images/team/doug-watson.jpg";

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
