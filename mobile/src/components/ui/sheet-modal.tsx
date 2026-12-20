import type { ReactNode } from 'react';
import { Modal } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

type SheetModalProps = {
  visible: boolean;
  onRequestClose: () => void;
  children: ReactNode;
};

/**
 * The one full sheet for every Add, Edit and Filter form. Both bars are translucent so an Android
 * sheet draws edge to edge on every version, and its own safe area keeps the bottom gap to the home
 * bar only, not the tab bar the sheet covers.
 */
export function SheetModal({ visible, onRequestClose, children }: SheetModalProps) {
  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onRequestClose}
    >
      <SafeAreaProvider>{children}</SafeAreaProvider>
    </Modal>
  );
}
