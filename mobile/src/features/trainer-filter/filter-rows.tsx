import { Fragment, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { ChoiceMark } from '@/components/ui/choice-mark';
import { InitialsAvatar } from '@/components/ui/initials-avatar';
import { size } from '@/constants/theme';
import { useTranslation } from '@/i18n';

const AVATAR = Math.round(size.avatar * 0.7);

type SectionProps = { title: string; one: boolean; children: ReactNode };

/** One part of the filter sheet: a small heading ("Show", "Sort", "Trainer") and its rows. */
export function SheetSection({ title, one, children }: SectionProps) {
  return (
    <View className="gap-xs pt-sm">
      <Text
        accessibilityRole="header"
        className="text-eyebrow uppercase tracking-widest text-muted"
      >
        {title}
      </Text>
      <View accessibilityRole={one ? 'radiogroup' : undefined} accessibilityLabel={title}>
        {children}
      </View>
    </View>
  );
}

type OptionRowProps = { label: string; on: boolean; onPress: () => void };

/** A "pick one" row with a round button at the end, such as All or Unseen, or a sort. */
export function OptionRow({ label, on, onPress }: OptionRowProps) {
  return (
    <>
      <Pressable
        accessibilityRole="radio"
        accessibilityLabel={label}
        accessibilityState={{ checked: on }}
        onPress={onPress}
        className="min-h-control flex-row items-center gap-compact py-sm active:opacity-70"
      >
        <Text className="flex-1 text-body text-foreground">{label}</Text>
        <ChoiceMark state={on ? 'on' : 'off'} shape="round" />
      </Pressable>
      <Divider />
    </>
  );
}

type AccountTrainerSectionProps = {
  trainers: readonly { id: string; name: string; photoUrl?: string }[];
  chosen: readonly string[];
  onPick: (id: string) => void;
};

/**
 * Trainer accounts to tick, for lists from our server. An account has no Team page photo
 * (decision 0063), so it shows initials; with no trainers the section is left out.
 */
export function AccountTrainerSection({ trainers, chosen, onPick }: AccountTrainerSectionProps) {
  const { t } = useTranslation();
  if (trainers.length === 0) return null;
  return (
    <SheetSection title={t('trainerFilter.trainer')} one={false}>
      {trainers.map(({ id, name, photoUrl }) => (
        <Fragment key={id}>
          <Pressable
            testID={`pick-trainer-${id}`}
            accessibilityRole="checkbox"
            accessibilityLabel={name}
            accessibilityState={{ checked: chosen.includes(id) }}
            onPress={() => onPick(id)}
            className="min-h-control flex-row items-center gap-compact py-sm active:opacity-70"
          >
            <InitialsAvatar
              name={name}
              photoUrl={photoUrl}
              size={AVATAR}
              textClassName="text-caption font-semibold"
            />
            <Text className="flex-1 text-label text-foreground" numberOfLines={1}>
              {name}
            </Text>
            <ChoiceMark state={chosen.includes(id) ? 'on' : 'off'} shape="box" />
          </Pressable>
          <Divider />
        </Fragment>
      ))}
    </SheetSection>
  );
}

/** A thin line under a row. Its own view, because a bottom border drew side lines too on iPhone. */
function Divider() {
  return <View className="h-hair bg-hairline" />;
}
