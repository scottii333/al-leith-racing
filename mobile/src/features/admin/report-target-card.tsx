import type { Href } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { arrowForward } from '@/components/ui/arrow-icons';
import { Icon } from '@/components/ui/icon';
import { size } from '@/constants/theme';
import { useOpenScreen } from '@/hooks/use-open-screen';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import type { ReportTarget } from '@/lib/api/admin-reports-read';

import { ReportTile, TintTile } from './report-tile';

// At the largest text sizes a long name would break mid-word; twice the size still fits a phone.
const TITLE_MAX_SCALE = 2;

/**
 * What the report is about, with a link to see it in the app. A comment opens its update; an
 * account opens its page in Members, which every role has.
 */
export function TargetCard({ target }: { target: ReportTarget }) {
  const { t } = useTranslation();
  if (target.kind === 'update') {
    return (
      <Card
        link={t('adminReports.openUpdate')}
        href={target.hidden ? undefined : `/members/post/${target.id}`}
      >
        <Headed kind="update" eyebrow={t('adminReports.kinds.update')} title={target.horse}>
          {target.trainer.fullName}
        </Headed>
        {target.hidden ? <Pill text={t('adminReports.hidden')} /> : null}
      </Card>
    );
  }
  if (target.kind === 'comment') {
    return (
      <Card
        link={t('adminReports.openUpdate')}
        href={target.hidden ? undefined : `/members/post/${target.updateId}`}
      >
        <CommentTop author={target.author.fullName} />
        <Text selectable className="text-body text-foreground">
          {target.body}
        </Text>
        {target.hidden ? <Pill text={t('adminReports.hidden')} /> : null}
      </Card>
    );
  }
  const role = target.role ? t(`members.roles.${target.role}`) : undefined;
  return (
    <Card link={t('adminReports.openProfile')} href={`/members/admin-member/${target.id}`}>
      <Headed kind="member" eyebrow={t('adminReports.kinds.member')} title={target.fullName}>
        {role}
      </Headed>
      {target.status === 'removed' ? <Pill text={t('admin.removed')} /> : null}
    </Card>
  );
}

/**
 * The rounded card: what it is about on top, then the link row under a hairline. A hidden update or
 * comment has no page for the admin (our server says not found), so it has no link.
 */
function Card({ link, href, children }: { link: string; href?: Href; children: ReactNode }) {
  return (
    <View className="overflow-hidden rounded-card border border-hairline bg-surface">
      <View className="gap-compact p-md">{children}</View>
      {href ? <OpenRow link={link} href={href} /> : null}
    </View>
  );
}

function OpenRow({ link, href }: { link: string; href: Href }) {
  const theme = useTheme();
  const openScreen = useOpenScreen();
  return (
    <>
      <View className="h-hair bg-hairline" />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={link}
        onPress={() => openScreen(href)}
        className="min-h-control flex-row items-center gap-compact px-md py-compact active:opacity-70"
      >
        <Text className="flex-1 text-body text-primary">{link}</Text>
        <Icon name={arrowForward()} size={14} color={theme.muted} />
      </Pressable>
    </>
  );
}

type HeadedProps = {
  kind: 'update' | 'member';
  eyebrow: string;
  title: string;
  children?: string;
};

/** The tile, then a small kind word, the name in the display face, and one line under it. */
function Headed({ kind, eyebrow, title, children }: HeadedProps) {
  return (
    <View className="flex-row items-center gap-compact">
      <ReportTile kind={kind} size={size.avatar} />
      <View className="flex-1 gap-hair">
        <Text className="text-eyebrow uppercase tracking-widest text-muted">{eyebrow}</Text>
        <Text
          accessibilityRole="header"
          maxFontSizeMultiplier={TITLE_MAX_SCALE}
          className="font-display text-heading text-foreground"
        >
          {title}
        </Text>
        {children ? <Text className="text-caption text-muted">{children}</Text> : null}
      </View>
    </View>
  );
}

/** Who wrote the comment, with the person sign (accounts have no photo yet, issue #199). */
function CommentTop({ author }: { author: string }) {
  const { t } = useTranslation();
  return (
    <View className="flex-row items-center gap-compact">
      <TintTile size={size.touch} icon="user" round />
      <View className="flex-1">
        <Text className="text-label text-foreground">{author}</Text>
        <Text className="text-caption text-muted">{t('adminReports.kinds.comment')}</Text>
      </View>
    </View>
  );
}

/** A small cream pill, for Hidden or Removed. */
function Pill({ text }: { text: string }) {
  return (
    <View className="self-start rounded-full bg-tint px-sm py-hair">
      <Text className="text-caption font-semibold text-primary">{text}</Text>
    </View>
  );
}
