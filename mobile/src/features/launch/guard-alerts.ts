import { Alert, type AlertButton } from 'react-native';

import { isAppCovered, isAppLocked } from './app-lock';

const locked = () => isAppLocked() || isAppCovered();

/** An alert opened while the app was open stays on the phone after it locks, so its buttons then do nothing. */
export function guardButtons(buttons: AlertButton[] | undefined): AlertButton[] | undefined {
  // The unlock screen's own alerts open while locked, and must keep working.
  if (locked()) return buttons;
  return buttons?.map(({ onPress, ...button }) => ({
    ...button,
    onPress: onPress && ((value) => (locked() ? undefined : onPress(value))),
  }));
}

let guarded = false;

/** Puts the guard on every alert, once, so no screen has to remember it. */
export function guardAlerts() {
  if (guarded) return;
  guarded = true;
  const show = Alert.alert.bind(Alert);
  Alert.alert = (title, message, buttons, options) =>
    show(title, message, guardButtons(buttons), options);
}
