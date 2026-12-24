import { GameScreen } from '@/features/game/game-screen';
import { ScreenReady } from '@/lib/observe';

export default function GameRoute() {
  return (
    <>
      <GameScreen />
      <ScreenReady />
    </>
  );
}
