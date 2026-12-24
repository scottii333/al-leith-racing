import { type DomWebViewRef, WebView } from '@expo/dom-webview';
import { useEffect, useRef, useState } from 'react';
import { AppState, BackHandler, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { awayCommand, roomCommand, STEP_BACK } from '@/features/game/game-commands';
import { loadGameMemory, saveGameMemory } from '@/features/game/game-memory';
import { readMessage } from '@/features/game/game-messages';
import { useTranslation } from '@/i18n';

type GameViewProps = {
  /** The game's file on this phone. */
  file: string;
  /** False while the phone is still turning. */
  shown: boolean;
  onClose: () => void;
  /** The phone stopped the game, for example because it ran out of memory. */
  onStopped: () => void;
};

/** The game itself: our own page, shipped with the app, in a web view that may not reach the internet. */
export function GameView({ file, shown, onClose, onStopped }: GameViewProps) {
  const { language } = useTranslation();
  const view = useRef<DomWebViewRef>(null);
  const insets = useSafeAreaInsets();
  const [ready, setReady] = useState(false);
  // Read once: a new value here would load the page again in the middle of a race.
  const [start] = useState(() => ({ language, saved: loadGameMemory() }));

  useEffect(() => {
    const app = AppState.addEventListener('change', (state) =>
      view.current?.injectJavaScript(awayCommand(state !== 'active')),
    );
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      view.current?.injectJavaScript(STEP_BACK);
      return true;
    });
    return () => {
      app.remove();
      back.remove();
    };
  }, []);

  useEffect(() => {
    if (ready) view.current?.injectJavaScript(roomCommand(insets));
  }, [ready, insets]);

  const hear = (data: string) => {
    const message = readMessage(data);
    if (message?.type === 'ready') setReady(true);
    if (message?.type === 'save') saveGameMemory(message.saved);
    if (message?.type === 'close') onClose();
  };

  return (
    <WebView
      ref={view}
      source={{ uri: file }}
      injectedJavaScriptObject={start}
      onMessage={({ nativeEvent }) => hear(nativeEvent.data)}
      onContentProcessDidTerminate={onStopped}
      onRenderProcessGone={onStopped}
      // The race starts its music by itself after the countdown.
      mediaPlaybackRequiresUserAction={false}
      contentInsetAdjustmentBehavior="never"
      automaticallyAdjustContentInsets={false}
      bounces={false}
      scrollEnabled={false}
      showsVerticalScrollIndicator={false}
      showsHorizontalScrollIndicator={false}
      style={[styles.page, { opacity: shown ? 1 : 0 }]}
    />
  );
}

const styles = StyleSheet.create({
  // See-through, so the dark screen behind shows until the page has drawn; its own empty page is white.
  page: { flex: 1, backgroundColor: 'transparent' },
});
