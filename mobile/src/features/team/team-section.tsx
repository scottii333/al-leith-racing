import { SymbolView } from 'expo-symbols';
import { I18nManager, Pressable, StyleSheet, Text, View } from 'react-native';

import { size } from '@/constants/theme';
import { TrainerPhoto } from '@/features/team/trainer-photo';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import { getTeamIn, type TeamCountry, type TeamKey, type TeamMember } from '@/lib/data/team';

type RowProps = { member: TeamMember; first: boolean; selected: boolean; onPress: () => void };

function TeamListRow({ member, first, selected, onPress }: RowProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const name = t(`team.members.${member.key}.name`);
  const trains = t('team.trains', { horse: member.knownFor });

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}. ${trains}`}
      accessibilityState={{ selected }}
      onPress={onPress}
      className={`flex-row items-center gap-compact px-md active:opacity-70 ${selected ? 'bg-tint' : ''}`}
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
        <SymbolView
          name={{
            ios: 'chevron.forward',
            android: I18nManager.isRTL ? 'chevron_left' : 'chevron_right',
          }}
          size={14}
          tintColor={theme.muted}
        />
      </View>
    </Pressable>
  );
}

type TeamSectionProps = {
  country: TeamCountry;
  selected?: TeamKey;
  onOpen: (key: TeamKey) => void;
};

/** One country: a small heading with the count, then its trainers as a tidy list. */
export function TeamSection({ country, selected, onOpen }: TeamSectionProps) {
  const { t } = useTranslation();
  const members = getTeamIn(country);

  return (
    <View className="gap-sm">
      <View className="flex-row justify-between px-xs">
        <Text
          accessibilityRole="header"
          className="text-eyebrow uppercase tracking-wider text-muted"
        >
          {t(`team.countries.${country}`)}
        </Text>
        <Text className="text-caption text-muted">{members.length}</Text>
      </View>
      <View className="overflow-hidden rounded-xl border border-hairline bg-surface">
        {members.map((member, index) => (
          <TeamListRow
            key={member.key}
            member={member}
            first={index === 0}
            selected={member.key === selected}
            onPress={() => onOpen(member.key)}
          />
        ))}
      </View>
    </View>
  );
}
