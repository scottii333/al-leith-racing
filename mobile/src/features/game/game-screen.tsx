import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { size } from '@/constants/theme';
import { gameFile } from '@/features/game/game-file';
import { GameView } from '@/features/game/game-view';
import { useSideways } from '@/features/game/use-sideways';
import { useBack } from '@/hooks/use-back';
import { turnSideways } from '@/hooks/use-orientation-lock';
import { useTranslation } from '@/i18n';

/** Shown when the game could not start or the phone stopped it. */
function GameProblem({ onRetry, onClose }: { onRetry: () => void; onClose: () => void }) {
  const { t } = useTranslation();
  return (
    <View className="flex-1 items-center justify-center p-lg">
      <View className="w-full gap-md" style={{ maxWidth: size.calendarWidth }}>
        <Text
          accessibilityRole="header"
          className="text-center font-display text-section text-hero-text"
        >
          {t('game.problem')}
        </Text>
        <Button title={t('loadProblem.retry')} variant="onPhoto" onPress={onRetry} />
        <Button title={t('common.close')} variant="onPhoto" onPress={onClose} />
      </View>
    </View>
  );
}

/** The horse game, full screen and sideways. Anyone can play; it needs no account and no internet. */
export function GameScreen() {
  const back = useBack('/home');
  const shown = useSideways();
  const [file, setFile] = useState<string>();
  const [stopped, setStopped] = useState(false);
  const [leaving, setLeaving] = useState(false);
  // A new number opens the page again from the start.
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    gameFile().then(setFile, () => setStopped(true));
  }, [attempt]);

  // The phone turns upright first, so Home is never seen sideways.
  const close = () => {
    setLeaving(true);
    void turnSideways(false).then(back);
  };

  const retry = () => {
    setStopped(false);
    setAttempt((count) => count + 1);
  };

  return (
    <View className="flex-1 bg-hero-scrim">
      <StatusBar hidden />
      {stopped ? <GameProblem onRetry={retry} onClose={close} /> : null}
      {file && !stopped ? (
        <GameView
          key={attempt}
          file={file}
          shown={shown && !leaving}
          onClose={close}
          onStopped={() => setStopped(true)}
        />
      ) : null}
    </View>
  );
}
