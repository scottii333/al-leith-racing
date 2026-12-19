import type { ImageSource } from 'expo-image';

// Made by scripts/content-snapshot.mjs from the pictures in src/assets: do not edit by hand.
// Image paths must be written out: `@/` does not work in `require`.
export type SeedPhotos = { photo: ImageSource; thumb?: ImageSource; newsPhoto?: ImageSource };

export const SEED_TRAINER_PHOTOS: Readonly<Record<string, SeedPhotos>> = {
  'antonio-cintra': {
    photo: require('../../assets/team/cintra.jpg'),
    thumb: require('../../assets/team/thumbs/cintra.jpg'),
  },
  'julio-olascoaga': {
    photo: require('../../assets/team/olascoaga.jpg'),
    thumb: require('../../assets/team/thumbs/olascoaga.jpg'),
  },
  'doug-watson': {
    photo: require('../../assets/team/watson.jpg'),
    thumb: require('../../assets/team/thumbs/watson.jpg'),
  },
  'ahmad-bin-harmash': {
    photo: require('../../assets/team/harmash.jpg'),
    thumb: require('../../assets/team/thumbs/harmash.jpg'),
  },
  'ibrahim-al-hadhrami': {
    photo: require('../../assets/team/hadhrami.jpg'),
    thumb: require('../../assets/team/thumbs/hadhrami.jpg'),
  },
  'tahnon-helal-alalawi': {
    photo: require('../../assets/team/alaoui.jpg'),
    thumb: require('../../assets/team/thumbs/alaoui.jpg'),
  },
  'damien-de-watrigant': {
    photo: require('../../assets/team/watrigant.jpg'),
    thumb: require('../../assets/team/thumbs/watrigant.jpg'),
  },
  'francois-monfort': {
    photo: require('../../assets/team/monfort.jpg'),
    thumb: require('../../assets/team/thumbs/monfort.jpg'),
  },
  'jerome-reynier': {
    photo: require('../../assets/team/reynier.jpg'),
    thumb: require('../../assets/team/thumbs/reynier.jpg'),
  },
  'thomas-fourcy': {
    photo: require('../../assets/team/fourcy.jpg'),
    thumb: require('../../assets/team/thumbs/fourcy.jpg'),
  },
  'xavier-thomas-demeaulte': {
    photo: require('../../assets/team/demeaulte.jpg'),
    thumb: require('../../assets/team/thumbs/demeaulte.jpg'),
  },
  'gianluca-bietolini': {
    photo: require('../../assets/team/bietolini.jpg'),
    thumb: require('../../assets/team/thumbs/bietolini.jpg'),
  },
  'karl-burke': {
    photo: require('../../assets/team/burke.jpg'),
    thumb: require('../../assets/team/thumbs/burke.jpg'),
  },
};

export const SEED_WIN_PHOTOS: Readonly<Record<string, SeedPhotos>> = {
  'al-laith-uae-breeders-cup-for-arabian-purebreds-2026': {
    photo: require('../../assets/wins/alLaithBreedersCup.jpg'),
    thumb: require('../../assets/wins/thumbs/alLaithBreedersCup.jpg'),
  },
  'al-leith-shadow-arn-2026': {
    photo: require('../../assets/wins/shadowMeydan.jpg'),
    thumb: require('../../assets/wins/thumbs/shadowMeydan.jpg'),
  },
  'al-leith-warrior-the-ghaf-tree-stakes-2026': {
    photo: require('../../assets/wins/warriorJebelAli.jpg'),
    thumb: require('../../assets/wins/thumbs/warriorJebelAli.jpg'),
  },
  'ezz-al-leith-ebf-novice-stakes-2026': {
    photo: require('../../assets/wins/ezzSouthwell.jpg'),
    thumb: require('../../assets/wins/thumbs/ezzSouthwell.jpg'),
  },
  'mossoul-al-asayl-maiden-2026': {
    photo: require('../../assets/wins/mossoulAbuDhabi.jpg'),
    thumb: require('../../assets/wins/thumbs/mossoulAbuDhabi.jpg'),
  },
  'majd-al-leith-azizi-riviera-2026': {
    photo: require('../../assets/wins/majdMeydan.jpg'),
    thumb: require('../../assets/wins/thumbs/majdMeydan.jpg'),
    newsPhoto: require('../../assets/wins/majdFinish.jpg'),
  },
  'karama-al-leith-prix-du-clos-guiot-2026': {
    photo: require('../../assets/wins/karamaMarseille.jpg'),
    thumb: require('../../assets/wins/thumbs/karamaMarseille.jpg'),
    newsPhoto: require('../../assets/wins/karamaParade.jpg'),
  },
  'spareo-prix-mushrae-2026': {
    photo: require('../../assets/wins/spareoToulouse.jpg'),
    thumb: require('../../assets/wins/thumbs/spareoToulouse.jpg'),
    newsPhoto: require('../../assets/wins/spareoPresentation.jpg'),
  },
  'miss-yechance-prix-de-l-abbaye-de-longchamp-2026': {
    photo: require('../../assets/wins/abbayePresentation.jpg'),
    thumb: require('../../assets/wins/thumbs/abbayePresentation.jpg'),
  },
  'laith-prix-alsace-lait-prix-du-rhin-2026': {
    photo: require('../../assets/wins/laithStrasbourg.jpg'),
    thumb: require('../../assets/wins/thumbs/laithStrasbourg.jpg'),
  },
  'miss-yechance-dubai-international-airport-world-trophy-2026': {
    photo: require('../../assets/wins/yechanceReturn.jpg'),
    thumb: require('../../assets/wins/thumbs/yechanceReturn.jpg'),
  },
  'buraak-uae-president-cup-2026': {
    photo: require('../../assets/wins/buraakAnfa.jpg'),
    thumb: require('../../assets/wins/thumbs/buraakAnfa.jpg'),
  },
  'miss-yechance-irish-thoroughbred-marketing-handicap-2026': {
    photo: require('../../assets/wins/yechanceYork.jpg'),
    thumb: require('../../assets/wins/thumbs/yechanceYork.jpg'),
  },
  'al-leith-thunder-ess-maiden-cup-2026': {
    photo: require('../../assets/wins/thunderJebelAli.jpg'),
    thumb: require('../../assets/wins/thumbs/thunderJebelAli.jpg'),
  },
  'vercors-emaar-velocity-handicap-2026': {
    photo: require('../../assets/wins/vercorsMeydan.jpg'),
    thumb: require('../../assets/wins/thumbs/vercorsMeydan.jpg'),
  },
  'antrim-azizi-milan-handicap-2026': {
    photo: require('../../assets/wins/antrimMeydan.jpg'),
    thumb: require('../../assets/wins/thumbs/antrimMeydan.jpg'),
  },
  'miss-yechance-dp-world-express-handicap-2026': {
    photo: require('../../assets/wins/yechanceDpWorld.jpg'),
    thumb: require('../../assets/wins/thumbs/yechanceDpWorld.jpg'),
  },
  'al-laith-conditions-race-2026': {
    photo: require('../../assets/wins/alLaithAlAin.jpg'),
    thumb: require('../../assets/wins/thumbs/alLaithAlAin.jpg'),
  },
  'al-laith-uae-breeders-cup-for-arabian-purebreds-2025': {
    photo: require('../../assets/wins/alLaithAbuDhabi.jpg'),
    thumb: require('../../assets/wins/thumbs/alLaithAbuDhabi.jpg'),
  },
  'antrim-all-weather-handicap-2025': {
    photo: require('../../assets/wins/antrimMeydan.jpg'),
    thumb: require('../../assets/wins/thumbs/antrimMeydan.jpg'),
  },
  'rakaan-2yo-maiden-stakes-daaeem-incentive-race-2025': {
    photo: require('../../assets/wins/rakaanJebelAli.jpg'),
    thumb: require('../../assets/wins/thumbs/rakaanJebelAli.jpg'),
  },
  'miss-yechance-ebf-restricted-novice-stakes-2025': {
    photo: require('../../assets/wins/yechanceCatterick.jpg'),
    thumb: require('../../assets/wins/thumbs/yechanceCatterick.jpg'),
  },
};
