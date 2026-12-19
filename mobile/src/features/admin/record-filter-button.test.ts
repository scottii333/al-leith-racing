import { NO_FILTER } from '@/lib/api/record-filter';

import { filterButtonAccessibility } from './record-filter-button';

jest.mock('@/components/ui/glass-pill', () => ({ GlassPillFace: () => null }));
jest.mock('@/components/ui/icon', () => ({ Icon: () => null }));

describe('filterButtonAccessibility', () => {
  it('is a button with the given name, not selected when no choice is on', () => {
    expect(filterButtonAccessibility(NO_FILTER, 'Filter')).toEqual({
      accessibilityRole: 'button',
      accessibilityLabel: 'Filter',
      accessibilityState: { selected: false },
    });
  });

  it('is selected once a choice is on', () => {
    expect(filterButtonAccessibility({ show: 'invites' }, 'Filter').accessibilityState).toEqual({
      selected: true,
    });
  });

  it('is not selected for a Reported choice that Show does not allow', () => {
    expect(filterButtonAccessibility({ reported: 'member' }, 'Filter').accessibilityState).toEqual({
      selected: false,
    });
  });
});
