import { filterButtonLook } from '@/components/ui/filter-button-look';

describe('filterButtonLook', () => {
  it('is the cream circle with a dark icon when no choice is on', () => {
    expect(filterButtonLook(0)).toEqual({ box: 'bg-tint', icon: 'foreground' });
  });

  it('turns to the main colour with a light icon when any choice is on', () => {
    expect(filterButtonLook(1)).toEqual({ box: 'bg-primary', icon: 'on-primary' });
    expect(filterButtonLook(3).box).toBe('bg-primary');
  });
});
