import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, ActivityIndicator, Pressable, Text } from 'react-native';

import { formatWait, secondsLeft } from '@/features/sign-in/resend-wait';
import { usePressOnce } from '@/hooks/use-press-once';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';

/** Seconds left before a new code may be asked for, updated each second while waiting. */
function useResendWait(sentAt: number | undefined): number {
  const [now, setNow] = useState(Date.now);
  const left = secondsLeft(sentAt, now);
  const waiting = left > 0;

  useEffect(() => {
    if (!waiting) return;
    // Each tick reads the clock again, so the count is right after the app was in the background.
    // Ticking twice a second keeps the shown second from skipping.
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, [waiting, sentAt]);

  return left;
}

/** Says "ready" once when a wait ends, never every second, so screen readers are not flooded. */
function useAnnounceWhenReady(waiting: boolean, words: string) {
  const waited = useRef(false);
  useEffect(() => {
    if (waiting) waited.current = true;
    else if (waited.current) {
      waited.current = false;
      AccessibilityInfo.announceForAccessibility(words);
    }
  }, [waiting, words]);
}

type Props = {
  /** When the last code was sent: the link waits 60 seconds from then. */
  sentAt?: number;
  /** True while a new code is being sent: the link shows a spinner. */
  sending?: boolean;
  /** True while the new password is being saved. */
  disabled?: boolean;
  onPress: () => void;
};

/** "Send a new code" under the card's main button, with its 60-second wait. */
export function ResendLink({ sentAt, sending = false, disabled = false, onPress }: Props) {
  const { t } = useTranslation();
  const theme = useTheme();
  const left = useResendWait(sentAt);
  const waiting = left > 0;
  const off = waiting || sending || disabled;
  const { press } = usePressOnce(onPress);
  useAnnounceWhenReady(waiting, t('forgotPassword.resendReady'));

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: off, busy: sending }}
      accessibilityLabel={t('forgotPassword.resend')}
      accessibilityValue={
        waiting ? { text: t('forgotPassword.waitSeconds', { seconds: String(left) }) } : undefined
      }
      disabled={off}
      onPress={press}
      className="min-h-touch flex-row items-center justify-center gap-sm self-center active:opacity-70"
    >
      {sending ? <ActivityIndicator size="small" color={theme.muted} /> : null}
      <Text
        className={off ? 'text-label text-muted' : 'text-label text-primary'}
        style={{ fontVariant: ['tabular-nums'] }}
      >
        {waiting
          ? t('forgotPassword.resendIn', { time: formatWait(left) })
          : t('forgotPassword.resend')}
      </Text>
    </Pressable>
  );
}
