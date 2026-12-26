import { ScrollView, useWindowDimensions, View } from 'react-native';

import { GlassPill } from '@/components/ui/glass-pill';
import { ScreenPlaceholder } from '@/components/ui/screen-placeholder';
import { size, spacing } from '@/constants/theme';
import { findMember } from '@/features/public-content/select-public';
import { usePublicContent } from '@/features/public-content/use-public-content';
import { TrainerDetails } from '@/features/team/trainer-details';
import { backOnce, useBack } from '@/hooks/use-back';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useTranslation } from '@/i18n';

/** The sheet that slides up when a trainer is tapped. Swipe down or tap Close to put it away. */
export function TrainerSheet({ memberKey }: { memberKey: string | undefined }) {
  const { t } = useTranslation();
  // Opened from a link, Close goes to Team, where the trainers are, instead of Welcome.
  const close = useBack('/team');
  const { width } = useWindowDimensions();
  const padding = useSafePadding({ bottom: spacing.xl, side: spacing.edge });
  // The key comes from a link, so only a trainer who is really on the team is shown.
  const member = findMember(usePublicContent().team, memberKey);
  if (!member)
    return (
      <ScreenPlaceholder
        title={t('team.title')}
        message={t('team.notFound')}
        back={{ label: t('team.close'), fallback: '/team', sheet: true }}
      />
    );
  const contentWidth = Math.min(width, size.form) - padding.paddingLeft - padding.paddingRight;

  return (
    // The ScrollView is the sheet's root (as in Sign in): a wrapping flex view would collapse in a sheet.
    <ScrollView
      className="bg-background"
      // Without this, dragging down on Android closes the sheet instead of scrolling back up.
      nestedScrollEnabled
      contentContainerClassName="items-center"
      contentContainerStyle={padding}
    >
      <View className="gap-sm pt-md" style={{ width: contentWidth }}>
        <View className="items-end">
          <GlassPill label={t('team.close')} icon="close" onPress={backOnce(close)} />
        </View>
        <TrainerDetails member={member} width={contentWidth} />
      </View>
    </ScrollView>
  );
}
