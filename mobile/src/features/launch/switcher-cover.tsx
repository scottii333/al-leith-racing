import { StyleSheet, View } from 'react-native';

import { Logo } from '@/components/ui/logo';
import { spacing } from '@/constants/theme';

import { useAppHidden } from './app-lock';
import { CREST } from './launch-motion';
import { AboveEverything } from './lock-cover';

/**
 * What an iPhone's app switcher shows of a signed-in person's app: the same crest as when the app
 * opens, not their things. The pages stay as they are underneath, so an upload or a form goes on.
 */
export function SwitcherCover() {
  if (!useAppHidden()) return null;
  return (
    <AboveEverything>
      <View
        accessibilityElementsHidden
        style={StyleSheet.absoluteFill}
        className="items-center justify-center bg-background"
      >
        <View
          className="items-center justify-center rounded-xl bg-hero-logo-tile"
          style={{ width: CREST, height: CREST }}
        >
          <Logo size={CREST - spacing.edge} alt="" />
        </View>
      </View>
    </AboveEverything>
  );
}
