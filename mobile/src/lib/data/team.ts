import type { ImageSource } from 'expo-image';

/**
 * The trainers in the website's order (client/src/lib/team.ts), with country and portrait; later
 * from our server. Names, roles and the short bios some have are in src/messages under `team.members.<key>`.
 */
export type TeamKey =
  | 'burke'
  | 'cintra'
  | 'olascoaga'
  | 'watson'
  | 'harmash'
  | 'hadhrami'
  | 'mehairbi'
  | 'alaoui'
  | 'watrigant'
  | 'monfort'
  | 'reynier'
  | 'fourcy'
  | 'demeaulte'
  | 'bietolini';
export type TeamCountry = 'uae' | 'uk' | 'france';

/** The order of the Team page's country sections. */
export const TEAM_COUNTRIES: readonly TeamCountry[] = ['uae', 'france', 'uk'];

export type TeamMember = {
  key: TeamKey;
  country: TeamCountry;
  /** One horse named in the trainer's bio on the website, shown under the name ("Trains ..."). */
  knownFor: string;
  /** Missing when there is no portrait yet: the screen shows the person's initials instead. */
  photo?: ImageSource;
  /** A small copy of the portrait for avatars (scripts/make-thumbnails.mjs). */
  thumb?: ImageSource;
};

// Image paths must be written out: `@/` does not work in `require`.
const TEAM: readonly TeamMember[] = [
  {
    key: 'burke',
    country: 'uk',
    knownFor: 'Miss Yechance',
    photo: require('../../assets/team/burke.jpg'),
    thumb: require('../../assets/team/thumbs/burke.jpg'),
  },
  {
    key: 'cintra',
    country: 'uae',
    knownFor: 'Vercors',
    photo: require('../../assets/team/cintra.jpg'),
    thumb: require('../../assets/team/thumbs/cintra.jpg'),
  },
  {
    key: 'olascoaga',
    country: 'uae',
    knownFor: 'Vercors',
    photo: require('../../assets/team/olascoaga.jpg'),
    thumb: require('../../assets/team/thumbs/olascoaga.jpg'),
  },
  {
    key: 'watson',
    country: 'uae',
    knownFor: 'Al Leith Glory',
    photo: require('../../assets/team/watson.jpg'),
    thumb: require('../../assets/team/thumbs/watson.jpg'),
  },
  {
    key: 'harmash',
    country: 'uae',
    knownFor: 'Alpine Trail',
    photo: require('../../assets/team/harmash.jpg'),
    thumb: require('../../assets/team/thumbs/harmash.jpg'),
  },
  {
    key: 'hadhrami',
    country: 'uae',
    knownFor: 'Al Mohandis',
    photo: require('../../assets/team/hadhrami.jpg'),
    thumb: require('../../assets/team/thumbs/hadhrami.jpg'),
  },
  { key: 'mehairbi', country: 'uae', knownFor: 'Al Laith' },
  {
    key: 'alaoui',
    country: 'uae',
    knownFor: 'Mossoul',
    photo: require('../../assets/team/alaoui.jpg'),
    thumb: require('../../assets/team/thumbs/alaoui.jpg'),
  },
  {
    key: 'watrigant',
    country: 'france',
    knownFor: 'Qashmir Pol',
    photo: require('../../assets/team/watrigant.jpg'),
    thumb: require('../../assets/team/thumbs/watrigant.jpg'),
  },
  {
    key: 'monfort',
    country: 'france',
    knownFor: 'Renad',
    photo: require('../../assets/team/monfort.jpg'),
    thumb: require('../../assets/team/thumbs/monfort.jpg'),
  },
  {
    key: 'reynier',
    country: 'france',
    knownFor: 'Laith',
    photo: require('../../assets/team/reynier.jpg'),
    thumb: require('../../assets/team/thumbs/reynier.jpg'),
  },
  {
    key: 'fourcy',
    country: 'france',
    knownFor: 'Gazelle Pol',
    photo: require('../../assets/team/fourcy.jpg'),
    thumb: require('../../assets/team/thumbs/fourcy.jpg'),
  },
  {
    key: 'demeaulte',
    country: 'france',
    knownFor: 'Spareo',
    photo: require('../../assets/team/demeaulte.jpg'),
    thumb: require('../../assets/team/thumbs/demeaulte.jpg'),
  },
  {
    key: 'bietolini',
    country: 'france',
    knownFor: 'Ghood',
    photo: require('../../assets/team/bietolini.jpg'),
    thumb: require('../../assets/team/thumbs/bietolini.jpg'),
  },
];

/** Everyone on the team, in the website's order. */
export function getTeam(): readonly TeamMember[] {
  return TEAM;
}

/** One team member, or nothing when the key is not on the team. */
export function getMember(key: string): TeamMember | undefined {
  return TEAM.find((member) => member.key === key);
}

/** The trainers of one country, in the website's order. */
export function getTeamIn(country: TeamCountry): readonly TeamMember[] {
  return TEAM.filter((member) => member.country === country);
}
