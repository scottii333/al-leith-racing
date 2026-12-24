// Everything here is made up and says so ("Sample"), on the reserved test domain, so it can never be mistaken for a real person, horse or result.
export const SAMPLE_EMAIL_DOMAIN = 'example.test';

export type SampleMember = {
  key: string;
  role: 'trainer' | 'owner';
  fullName: string;
};

// No system admin on purpose: the first real admin is made with `npm run admin:first`, which refuses while one exists.
export const SAMPLE_MEMBERS: readonly SampleMember[] = [
  { key: 'trainer-one', role: 'trainer', fullName: 'Sample Trainer One' },
  { key: 'trainer-two', role: 'trainer', fullName: 'Sample Trainer Two' },
  { key: 'owner-one', role: 'owner', fullName: 'Sample Owner One' },
  { key: 'owner-two', role: 'owner', fullName: 'Sample Owner Two' },
];

// A real Cognito account id is a UUID, so this can never be one: nobody can sign in as a sample member.
export const sampleCognitoId = (key: string) => `sample-preview-${key}`;
export const sampleEmail = (key: string) =>
  `sample-${key}@${SAMPLE_EMAIL_DOMAIN}`;

export const SAMPLE_TRAINER_WITH_UPDATES = 'Sample Trainer One';

export type SampleHorse = {
  name: string;
  trainer: string;
  sex: 'colt' | 'filly' | 'gelding' | 'mare';
  colour: string;
  foaledYear: number;
  races: { name: string; inDays: number; metres: number; raceClass: string }[];
  win: { raceName: string; date: string; winningTime: string; odds: string };
};

export const SAMPLE_HORSES: readonly SampleHorse[] = [
  {
    name: 'Sample Horse One',
    trainer: 'trainer-one',
    sex: 'colt',
    colour: 'Bay',
    foaledYear: 2021,
    races: [
      {
        name: 'Sample Maiden Stakes',
        inDays: 4,
        metres: 1600,
        raceClass: 'Class 4',
      },
      {
        name: 'Sample Handicap',
        inDays: 18,
        metres: 2000,
        raceClass: 'Class 3',
      },
    ],
    win: {
      raceName: 'Sample Cup',
      date: '2025-11-15',
      winningTime: '1:36.50',
      odds: '5/1',
    },
  },
  {
    name: 'Sample Horse Two',
    trainer: 'trainer-one',
    sex: 'filly',
    colour: 'Chestnut',
    foaledYear: 2022,
    races: [
      {
        name: 'Sample Fillies Stakes',
        inDays: 9,
        metres: 1400,
        raceClass: 'Class 3',
      },
    ],
    win: {
      raceName: 'Sample Sprint',
      date: '2025-12-06',
      winningTime: '1:23.10',
      odds: '11/4',
    },
  },
  {
    name: 'Sample Horse Three',
    trainer: 'trainer-two',
    sex: 'gelding',
    colour: 'Grey',
    foaledYear: 2020,
    races: [
      {
        name: 'Sample Distance Trophy',
        inDays: 12,
        metres: 2400,
        raceClass: 'Class 2',
      },
    ],
    win: {
      raceName: 'Sample Mile',
      date: '2025-10-18',
      winningTime: '1:35.80',
      odds: '7/2',
    },
  },
  {
    name: 'Sample Horse Four',
    trainer: 'trainer-two',
    sex: 'mare',
    colour: 'Black',
    foaledYear: 2021,
    races: [
      {
        name: 'Sample Mares Handicap',
        inDays: 25,
        metres: 1800,
        raceClass: 'Class 4',
      },
    ],
    win: {
      raceName: 'Sample Plate',
      date: '2025-11-29',
      winningTime: '1:49.20',
      odds: '9/1',
    },
  },
];
