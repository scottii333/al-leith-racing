import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Eyebrow } from '@/components/ui/eyebrow';
import { caretForward } from '@/components/ui/arrow-icons';
import { Icon } from '@/components/ui/icon';
import { size } from '@/constants/theme';
import type { PublicTrainer } from '@/features/public-content/public-views';
import { membersIn } from '@/features/public-content/select-public';
import { usePublicContent } from '@/features/public-content/use-public-content';
import { TrainerPhoto } from '@/features/team/trainer-photo';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import type { ContentCountry } from '@/lib/content/types';

type RowProps = { member: PublicTrainer; first: boolean; onPress: () => void };

function TeamListRow({ member, first, onPress }: RowProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const { name } = member;
  const trains = member.knownFor ? t('team.trains', { horse: member.knownFor }) : member.role;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}. ${trains}`}
      onPress={onPress}
      className="flex-row items-center gap-compact px-md active:opacity-70"
    >
      <View className="py-compact">
        <TrainerPhoto member={member} size={size.avatar} />
      </View>
      {/* The line between rows starts after the photo, as in iPhone lists. */}
      <View
        className="flex-1 flex-row items-center gap-sm self-stretch py-compact"
        style={{
          borderTopWidth: first ? 0 : StyleSheet.hairlineWidth,
          borderColor: theme.hairline,
        }}
      >
        <View className="flex-1 gap-xs">
          <Text className="text-label text-foreground">{name}</Text>
          <Text className="text-caption text-muted">{trains}</Text>
        </View>
        <Icon name={caretForward()} size={14} color={theme.muted} />
      </View>
    </Pressable>
  );
}

type TeamSectionProps = {
  country: ContentCountry;
  onOpen: (key: string) => void;
};

/** One country: a small heading with the count, then its trainers as a tidy list. */
export function TeamSection({ country, onOpen }: TeamSectionProps) {
  const { t } = useTranslation();
  const members = membersIn(usePublicContent().team, country);

  return (
    <View className="gap-sm">
      <View className="flex-row justify-between px-xs">
        <Eyebrow spacing="wider" accessibilityRole="header" className="text-eyebrow text-muted">
          {t(`team.countries.${country}`)}
        </Eyebrow>
        <Text className="text-caption text-muted">{members.length}</Text>
      </View>
      <View className="overflow-hidden rounded-xl border border-hairline bg-surface">
        {members.map((member, index) => (
          <TeamListRow
            key={member.key}
            member={member}
            first={index === 0}
            onPress={() => onOpen(member.key)}
          />
        ))}
      </View>
    </View>
  );
}
