import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { msUntilNextDay, todayIso } from '@/lib/data/race-days';

/**
 * Today on the UAE calendar, which moves on at midnight and when the app comes back to the front,
 * so a list never keeps yesterday's races.
 */
export function useToday(): string {
  const [today, setToday] = useState(() => todayIso());

  useEffect(() => {
    const refresh = () => setToday(todayIso());
    // A phone pauses timers in the background, so coming back to the app checks the day too.
    const timer = setTimeout(refresh, msUntilNextDay() + 1000);
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => {
      clearTimeout(timer);
      listener.remove();
    };
  }, [today]);

  return today;
}
