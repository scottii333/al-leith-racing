import { Fragment, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { ChoiceMark } from '@/components/ui/choice-mark';
import { InitialsAvatar } from '@/components/ui/initials-avatar';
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

type AccountTrainerSectionProps = {
  trainers: readonly { id: string; name: string }[];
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
      {trainers.map(({ id, name }) => (
        <Fragment key={id}>
          <Pressable
            testID={`pick-trainer-${id}`}
            accessibilityRole="checkbox"
            accessibilityLabel={name}
            accessibilityState={{ checked: chosen.includes(id) }}
            onPress={() => onPick(id)}
            className="min-h-control flex-row items-center gap-compact py-sm active:opacity-70"
          >
            <InitialsAvatar name={name} size={AVATAR} textClassName="text-caption font-semibold" />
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

type TrainerSectionProps = {
  chosen: readonly TeamKey[];
  onPick: (key: TeamKey) => void;
};

/** Every trainer in team order (Karl Burke first, as on the Team tab), each with a photo and a tick box. */
export function TrainerSection({ chosen, onPick }: TrainerSectionProps) {
  const { t } = useTranslation();
  return (
    <SheetSection title={t('trainerFilter.trainer')} one={false}>
      {getTeam().map((member) => (
        <TrainerRow
          key={member.key}
          member={member}
          ticked={chosen.includes(member.key)}
          onPress={() => onPick(member.key)}
        />
      ))}
    </SheetSection>
  );
}

type TrainerRowProps = { member: TeamMember; ticked: boolean; onPress: () => void };

function TrainerRow({ member, ticked, onPress }: TrainerRowProps) {
  const { t } = useTranslation();
  const name = t(`team.members.${member.key}.name`);
  return (
    <>
      <Pressable
        testID={`pick-trainer-${member.key}`}
        accessibilityRole="checkbox"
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
        <ChoiceMark state={ticked ? 'on' : 'off'} shape="box" />
      </Pressable>
      <Divider />
    </>
  );
}
