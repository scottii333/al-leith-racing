import { Pressable, Text, View } from 'react-native';

import { ChoiceMark } from '@/components/ui/choice-mark';
import { GlassPill } from '@/components/ui/glass-pill';
import { size } from '@/constants/theme';
import { TrainerPhoto } from '@/features/team/trainer-photo';
import { useTranslation } from '@/i18n';
import type { TeamMember } from '@/lib/data/team';

const AVATAR = Math.round(size.avatar * 0.7);
const DISABLED = 0.5;

type PickerTopProps = {
  title: string;
  canApply: boolean;
  onApply: () => void;
  onClose: () => void;
  edge: number;
};

/** Close on one side, the title in the middle, Apply on the other. */
export function PickerTop({ title, canApply, onApply, onClose, edge }: PickerTopProps) {
  const { t } = useTranslation();
  return (
    <View className="flex-row items-center gap-sm pb-sm" style={{ paddingHorizontal: edge }}>
      <GlassPill
        label={t('trainerFilter.close')}
        icon={{ ios: 'xmark', android: 'close' }}
        onPress={onClose}
      />
      <Text
        accessibilityRole="header"
        className="flex-1 text-center font-display text-title text-foreground"
      >
        {title}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: !canApply }}
        disabled={!canApply}
        onPress={onApply}
        className="min-h-touch justify-center rounded-full bg-primary px-md active:opacity-70"
        style={{ opacity: canApply ? 1 : DISABLED }}
      >
        <Text className="text-label font-semibold text-on-primary">{t('trainerFilter.apply')}</Text>
      </Pressable>
    </View>
  );
}

export function UnseenRow({ on, onPress }: { on: boolean; onPress: () => void }) {
  const { t } = useTranslation();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: on }}
      onPress={onPress}
      className="min-h-touch flex-row items-center gap-compact rounded-card bg-tint p-compact active:opacity-70"
    >
      <View className="flex-1">
        <Text className="text-label font-semibold text-foreground">
          {t('trainerFilter.onlyUnseen')}
        </Text>
        <Text className="text-caption text-muted">{t('trainerFilter.onlyUnseenHint')}</Text>
      </View>
      <ChoiceMark state={on ? 'on' : 'off'} shape="box" />
    </Pressable>
  );
}

export function AllRow({
  state,
  onPress,
}: {
  state: 'all' | 'some' | 'none';
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const mark = state === 'all' ? 'on' : state === 'some' ? 'mixed' : 'off';
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: state === 'all' ? true : state === 'some' ? 'mixed' : false }}
      onPress={onPress}
      className="min-h-touch flex-row items-center gap-compact py-sm active:opacity-70"
    >
      <Text className="flex-1 text-label font-semibold text-foreground">
        {t('trainerFilter.all')}
      </Text>
      <ChoiceMark state={mark} shape="box" />
    </Pressable>
  );
}

type TrainerRowProps = {
  member: TeamMember;
  mode: 'many' | 'one';
  ticked: boolean;
  onPress: () => void;
};

export function TrainerRow({ member, mode, ticked, onPress }: TrainerRowProps) {
  const { t } = useTranslation();
  const name = t(`team.members.${member.key}.name`);
  return (
    <Pressable
      testID={`pick-trainer-${member.key}`}
      accessibilityRole={mode === 'one' ? 'radio' : 'checkbox'}
      accessibilityLabel={name}
      accessibilityState={{ checked: ticked }}
      onPress={onPress}
      className="min-h-touch flex-row items-center gap-compact py-sm active:opacity-70"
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
  );
}
