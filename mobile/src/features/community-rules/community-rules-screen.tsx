import { useEffect, useState } from 'react';
import { BackHandler, ScrollView, Text, useWindowDimensions, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { GlassPill } from '@/components/ui/glass-pill';
import { Logo } from '@/components/ui/logo';
import { ErrorText } from '@/components/ui/error-text';
import { SAVE_PROBLEM_WORDS } from '@/components/ui/save-problem-text';
import { size, spacing } from '@/constants/theme';
import tokens from '@/constants/tokens.json';
import { useSignOut } from '@/features/settings/use-sign-out';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { type MessageKey, useTranslation } from '@/i18n';
import { agreeToCommunityRules, type RulesProblem } from '@/lib/auth';
import { formatNumber } from '@/lib/format-number';

import { COMMUNITY_RULES, COMMUNITY_RULES_VERSION } from './community-rules';

/** The round number in front of each rule, at the normal text size. */
const NUMBER_MARK = 28;
/** How far the number may grow with the phone's text size. */
const NUMBER_MAX_SCALE = 1.5;
/** The crest inside its tile, so the tile with its padding and edge is one touch size. */
const CREST = size.touch - spacing.sm - 2;

/**
 * Community rules, shown in place of the members' area until the person agrees (decision 0076).
 * One scroll with "I agree" after the last rule, and no Back: only I agree or Sign out leave it.
 */
export function CommunityRulesScreen() {
  const { t } = useTranslation();
  useBackClosesApp();
  const content = useSafePadding({ bottom: spacing.lg, side: spacing.edge });
  return (
    <View className="flex-1 bg-background">
      <TopBar />
      <ScrollView
        contentInsetAdjustmentBehavior="never"
        contentContainerClassName="gap-sm self-center tablet:max-w-form"
        contentContainerStyle={{ ...content, width: '100%', paddingTop: spacing.compact }}
      >
        {/* At the largest text sizes "Community" would break mid-word; twice the size still fits a phone. */}
        <Text
          accessibilityRole="header"
          maxFontSizeMultiplier={2}
          className="font-display text-hero text-foreground"
        >
          {t('communityRules.title')}
        </Text>
        <RuleList />
        <AgreeArea />
      </ScrollView>
    </View>
  );
}

/** Android's Back closes the app here, as on a tab's first page, since there is nothing behind it. */
function useBackClosesApp() {
  useEffect(() => {
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      BackHandler.exitApp();
      return true;
    });
    return () => listener.remove();
  }, []);
}

/** The crest, and Sign out opposite it: it stays in view while the rules scroll. */
function TopBar() {
  const { t } = useTranslation();
  const signOut = useSignOut();
  const edges = useSafePadding({ top: spacing.sm, side: spacing.edge });
  return (
    <View style={{ ...edges, paddingBottom: spacing.sm }}>
      <View className="w-full flex-row items-center justify-between self-center tablet:max-w-form">
        <View className="rounded-md border border-hairline bg-hero-logo-tile p-xs">
          <Logo size={CREST} alt="" />
        </View>
        <GlassPill label={t('settings.signOut')} title={t('settings.signOut')} onPress={signOut} />
      </View>
    </View>
  );
}

/** The six rules, each read by a screen reader as one item with its number. */
function RuleList() {
  const { t, language } = useTranslation();
  // The number grows with the text size only up to 1.5 times, so at the largest sizes the rule keeps the width.
  const { fontScale } = useWindowDimensions();
  const markScale = Math.min(fontScale, NUMBER_MAX_SCALE);
  const mark = Math.round(NUMBER_MARK * markScale);
  // Centres the circle on the rule's first line.
  const lift = (tokens.typography.body.lineHeight * fontScale - mark) / 2;
  return (
    <View className="mt-compact gap-compact">
      {COMMUNITY_RULES.map((rule, index) => (
        <View key={rule} accessible className="flex-row items-start gap-compact">
          <View
            className="items-center justify-center rounded-full bg-tint"
            style={{ width: mark, height: mark, marginTop: lift }}
          >
            <Text maxFontSizeMultiplier={NUMBER_MAX_SCALE} className="text-label text-primary">
              {formatNumber(index + 1, language)}
            </Text>
          </View>
          <Text className="flex-1 text-body text-foreground">{t(rule)}</Text>
        </View>
      ))}
    </View>
  );
}

/** Asks our server to keep the agreement; anything unexpected reads as no connection. */
async function agree(): Promise<RulesProblem | undefined> {
  try {
    return await agreeToCommunityRules(COMMUNITY_RULES_VERSION);
  } catch {
    return 'network';
  }
}

/** The usual save words, or the advice to update an app that shows older rules than our server's. */
function problemWords(problem: RulesProblem): MessageKey {
  return problem === 'old-app' ? 'communityRules.updateApp' : SAVE_PROBLEM_WORDS[problem];
}

/** The line that tapping means agreeing, then I agree. A failure stays here, above the button. */
function AgreeArea() {
  const { t } = useTranslation();
  const [problem, setProblem] = useState<RulesProblem>();
  // On success the members' area replaces this screen, so only a problem is left to show.
  const onAgree = async () => {
    setProblem(undefined);
    setProblem(await agree());
  };
  return (
    <View className="mt-sm gap-compact">
      <Text className="text-label font-normal text-muted">{t('communityRules.note')}</Text>
      <ErrorText text={problem ? t(problemWords(problem)) : undefined} />
      <Button title={t('communityRules.agree')} onPress={onAgree} testID="community-rules-agree" />
    </View>
  );
}
