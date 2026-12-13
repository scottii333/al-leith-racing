import { HomeFeed } from '@/features/home/home-feed';
import { ScreenReady } from '@/lib/observe';

export default function HomeScreen() {
  return (
    <>
      <HomeFeed />
      <ScreenReady />
    </>
  );
}
