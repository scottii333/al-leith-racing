import {
  createContext,
  type ReactNode,
  type RefObject,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Platform, View, type ViewInstance } from 'react-native';

type Popup = { element: ReactNode; onClose: () => void };
type HostSize = { width: number; height: number };

type PopupHostValue = {
  ref: RefObject<ViewInstance | null>;
  /** The host's own width and height, once it has been laid out. */
  size: HostSize | undefined;
  show: (popup: Popup) => void;
  hide: () => void;
  /** Closes the open popup, if there is one. */
  close: () => void;
};

const PopupHostContext = createContext<PopupHostValue | undefined>(undefined);

/** The host around the popup field being used, or nothing on a screen without one. */
export function usePopupHost() {
  return useContext(PopupHostContext);
}

type PopupHostProps = { className?: string; children: ReactNode };

/**
 * Put it around the whole content of a sheet or screen with popup fields, so the card is drawn in
 * the same coordinates as the boxes (rule R30). Android keeps the card's own window.
 */
export function PopupHost({ className = 'flex-1', children }: PopupHostProps) {
  if (Platform.OS !== 'ios') return <View className={className}>{children}</View>;
  return <HostedView className={className}>{children}</HostedView>;
}

function HostedView({ className, children }: Required<PopupHostProps>) {
  const ref = useRef<ViewInstance>(null);
  const closeRef = useRef<() => void>(undefined);
  const [size, setSize] = useState<HostSize>();
  const [popup, setPopup] = useState<Popup>();
  const show = useCallback((next: Popup) => {
    closeRef.current = next.onClose;
    setPopup(next);
  }, []);
  const hide = useCallback(() => {
    closeRef.current = undefined;
    setPopup(undefined);
  }, []);
  const close = useCallback(() => closeRef.current?.(), []);
  const value = useMemo(() => ({ ref, size, show, hide, close }), [size, show, hide, close]);

  return (
    <PopupHostContext.Provider value={value}>
      <View
        ref={ref}
        collapsable={false}
        className={className}
        onLayout={({ nativeEvent: { layout } }) =>
          setSize({ width: layout.width, height: layout.height })
        }
      >
        {children}
        <View pointerEvents="box-none" className="absolute inset-0">
          {popup?.element}
        </View>
      </View>
    </PopupHostContext.Provider>
  );
}
