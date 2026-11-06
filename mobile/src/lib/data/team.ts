import type { ImageSource } from 'expo-image';

/**
 * The trainers, in the website's order (client/src/lib/team.ts), with their country and portrait.
 * Names, roles and bios are in src/messages under `team.members.<key>`. Later from our server.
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

export type TeamMember = {
  key: TeamKey;
  country: TeamCountry;
  /** Missing when there is no portrait yet: the screen shows the person's initials instead. */
  photo?: ImageSource;
};

// Image paths must be written out: `@/` does not work in `require`.
const TEAM: readonly TeamMember[] = [
  { key: 'burke', country: 'uk', photo: require('../../assets/team/burke.jpg') },
  { key: 'cintra', country: 'uae', photo: require('../../assets/team/cintra.jpg') },
  { key: 'olascoaga', country: 'uae', photo: require('../../assets/team/olascoaga.jpg') },
  { key: 'watson', country: 'uae', photo: require('../../assets/team/watson.jpg') },
  { key: 'harmash', country: 'uae', photo: require('../../assets/team/harmash.jpg') },
  { key: 'hadhrami', country: 'uae', photo: require('../../assets/team/hadhrami.jpg') },
  { key: 'mehairbi', country: 'uae' },
  { key: 'alaoui', country: 'uae', photo: require('../../assets/team/alaoui.jpg') },
  { key: 'watrigant', country: 'france', photo: require('../../assets/team/watrigant.jpg') },
  { key: 'monfort', country: 'france', photo: require('../../assets/team/monfort.jpg') },
  { key: 'reynier', country: 'france', photo: require('../../assets/team/reynier.jpg') },
  { key: 'fourcy', country: 'france', photo: require('../../assets/team/fourcy.jpg') },
  { key: 'demeaulte', country: 'france', photo: require('../../assets/team/demeaulte.jpg') },
  { key: 'bietolini', country: 'france', photo: require('../../assets/team/bietolini.jpg') },
];

/** Everyone on the team, in the website's order. */
export function getTeam(): readonly TeamMember[] {
  return TEAM;
}

/** One team member, or nothing when the key is not on the team. */
export function getMember(key: string): TeamMember | undefined {
  return TEAM.find((member) => member.key === key);
}
