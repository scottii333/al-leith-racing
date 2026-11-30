import type { Win } from '@/lib/data/wins-list';

/** The 2025 wins, oldest first. Kept apart from the 2026 wins so each file stays short. */
// Image paths must be written out: `@/` does not work in `require`.
export const WINS_2025: readonly Win[] = [
  {
    key: 'yechanceCatterick',
    horse: 'Miss Yechance',
    isoDate: '2025-07-16',
    country: 'uk',
    trainers: [],
    photo: require('../../assets/wins/yechanceCatterick.jpg'),
  },
  {
    key: 'rakaan',
    horse: 'Rakaan',
    isoDate: '2025-11-15',
    country: 'uae',
    trainers: ['olascoaga'],
    photo: require('../../assets/wins/rakaanJebelAli.jpg'),
  },
  {
    key: 'antrimNewcastle',
    horse: 'Antrim',
    isoDate: '2025-12-05',
    country: 'uk',
    trainers: ['burke'],
    photo: require('../../assets/wins/antrimMeydan.jpg'),
  },
  {
    key: 'alLaith',
    horse: 'Al Laith',
    isoDate: '2025-12-06',
    country: 'uae',
    trainers: ['mehairbi'],
    photo: require('../../assets/wins/alLaithAbuDhabi.jpg'),
    focus: { left: '45%' },
  },
];
