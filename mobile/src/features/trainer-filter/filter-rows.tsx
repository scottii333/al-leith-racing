import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { ChoiceMark } from '@/components/ui/choice-mark';
import { size } from '@/constants/theme';
import { TrainerPhoto } from '@/features/team/trainer-photo';
import { useTranslation } from '@/i18n';
import { getTeam, type TeamKey, type TeamMember } from '@/lib/data/team';

const AVATAR = Math.round(size.avatar * 0.7);

type SectionProps = { title: string; one: boolean; children: ReactNode };

/** One part of the filter sheet: a small heading ("Show", "Sort", "Trainer") and its rows. */
export function SheetSection({ title, one, children }: SectionProps) {
  return (
    <View className="gap-xs pt-sm">
      <Text className="text-eyebrow uppercase tracking-widest text-muted">{title}</Text>
      <View accessibilityRole={one ? 'radiogroup' : undefined} accessibilityLabel={title}>
        {children}
      </View>
    </View>
  );
}

type OptionRowProps = { label: string; hint?: string; on: boolean; onPress: () => void };

/** A "pick one" row with a round button at the end, such as All or Unseen, or a sort. */
export function OptionRow({ label, hint, on, onPress }: OptionRowProps) {
  return (
    <>
      <Pressable
        accessibilityRole="radio"
        accessibilityLabel={hint ? `${label}, ${hint}` : label}
        accessibilityState={{ checked: on }}
        onPress={onPress}
        className="min-h-control flex-row items-center gap-compact py-sm active:opacity-70"
      >
        <View className="flex-1">
          <Text className="text-body text-foreground">{label}</Text>
          {hint ? <Text className="text-caption text-muted">{hint}</Text> : null}
        </View>
        <ChoiceMark state={on ? 'on' : 'off'} shape="round" />
      </Pressable>
      <Divider />
    </>
  );
}

/** A thin line under a row. Its own view, because a bottom border drew side lines too on iPhone. */
function Divider() {
  return <View className="h-hair bg-hairline" />;
}

type TrainerSectionProps = {
  /** "many": tick boxes (Updates, Horses). "one": round buttons (Races). */
  mode: 'many' | 'one';
  chosen: readonly TeamKey[];
  onPick: (key: TeamKey) => void;
};

/** Every trainer in team order (Karl Burke first, as on the Team tab), with a photo and a mark. */
export function TrainerSection({ mode, chosen, onPick }: TrainerSectionProps) {
  const { t } = useTranslation();
  return (
    <SheetSection title={t('trainerFilter.trainer')} one={mode === 'one'}>
      {getTeam().map((member) => (
        <TrainerRow
          key={member.key}
          member={member}
          mode={mode}
          ticked={chosen.includes(member.key)}
          onPress={() => onPick(member.key)}
        />
      ))}
    </SheetSection>
  );
}

type TrainerRowProps = {
  member: TeamMember;
  mode: 'many' | 'one';
  ticked: boolean;
  onPress: () => void;
};

function TrainerRow({ member, mode, ticked, onPress }: TrainerRowProps) {
  const { t } = useTranslation();
  const name = t(`team.members.${member.key}.name`);
  return (
    <>
      <Pressable
        testID={`pick-trainer-${member.key}`}
        accessibilityRole={mode === 'one' ? 'radio' : 'checkbox'}
        accessibilityLabel={name}
        accessibilityState={{ checked: ticked }}
        onPress={onPress}
        className="min-h-control flex-row items-center gap-compact py-sm active:opacity-70"
      >
        <TrainerPhoto member={member} size={AVATAR} corner={AVATAR / 2} />
        <View className="flex-1">
          <Text className="text-label text-foreground" numberOfLines={1}>
            {name}
          </Text>
          <Text className="text-caption text-muted" numberOfLines={1}>
            {t(`team.members.${member.key}.role`)}
          </Text>
        </View>
        <ChoiceMark state={ticked ? 'on' : 'off'} shape={mode === 'one' ? 'round' : 'box'} />
      </Pressable>
      <Divider />
    </>
  );
}
