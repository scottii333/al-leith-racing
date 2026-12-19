import { useState } from 'react';
import { Text, View } from 'react-native';

import { AddPill } from '@/components/ui/add-pill';
import { Button } from '@/components/ui/button';
import { EmptyBlock } from '@/components/ui/empty-block';
import { LoadProblem } from '@/components/ui/load-problem';
import { useSlowWait } from '@/hooks/use-slow-wait';
import { useTranslation } from '@/i18n';
import { useHorseWins } from '@/lib/api/horse-wins';

import { AddWinSheet } from './add-win-sheet';
import { useConfirmRemoveWin } from './use-remove-win';
import type { WinEditing } from './use-win-form';
import { formOfWin } from './win-form-values';
import { WinRow } from './win-row';
import { WinRowPlaceholders } from './win-row-placeholder';
import { winRecordView, type WinRecordView } from './win-record-view';

type HorseWinsRecordProps = {
  /** Our server's id of the horse, and its link key. */
  horseId: string;
  horseKey: string;
  /** True for the trainer who added the horse: only they add, edit and remove wins. */
  own: boolean;
};

/**
 * The Record of a horse from our server: its wins, newest first. Everyone who sees the horse reads
 * it; only the trainer who added it gets Add win and the "…" on each row (rule R28).
 */
export function HorseWinsRecord({ horseId, horseKey, own }: HorseWinsRecordProps) {
  const { t } = useTranslation();
  const server = useHorseWins(horseKey);
  const slow = useSlowWait(server.waiting);
  const view = winRecordView({ wins: server.wins, slow, failed: server.failed });
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<WinEditing>();

  return (
    <View className="gap-compact pt-xs">
      {view.state === 'shimmer' ? <WinRowPlaceholders /> : null}
      {view.state === 'problem' ? (
        <LoadProblem title={t('horseWins.cantLoad')} onRetry={server.reload} />
      ) : null}
      {view.empty ? <EmptyRecord onAdd={own ? () => setAdding(true) : undefined} /> : null}
      {view.state === 'ready' && !view.empty ? (
        <Rows
          view={view}
          server={server}
          onAdd={own ? () => setAdding(true) : undefined}
          onEdit={own ? setEditing : undefined}
        />
      ) : null}
      <AddWinSheet visible={adding} horseId={horseId} onClose={() => setAdding(false)} />
      {editing ? (
        <AddWinSheet
          visible
          horseId={horseId}
          editing={editing}
          onClose={() => setEditing(undefined)}
        />
      ) : null}
    </View>
  );
}

type RowsProps = {
  view: WinRecordView;
  server: Pick<ReturnType<typeof useHorseWins>, 'hasMore' | 'loadMore' | 'loadingMore'>;
  /** Left out for everyone but the trainer who added the horse. */
  onAdd: (() => void) | undefined;
  onEdit: ((editing: WinEditing) => void) | undefined;
};

/** Add win on top, the wins, and Show more when the Record has more pages. */
function Rows({ view, server, onAdd, onEdit }: RowsProps) {
  const { t } = useTranslation();
  const confirmRemove = useConfirmRemoveWin();
  return (
    <>
      {onAdd ? (
        <View className="pb-xs">
          <AddPill wide title={t('horseWins.add')} onPress={onAdd} testID="win-add" />
        </View>
      ) : null}
      {view.stale ? (
        <Text className="px-xs text-caption text-muted">{t('loadProblem.savedNote')}</Text>
      ) : null}
      {view.wins.map((win) => (
        <WinRow
          key={win.id}
          win={win}
          onEdit={onEdit ? (one) => onEdit({ id: one.id, start: formOfWin(one) }) : undefined}
          onRemove={onEdit ? (one) => confirmRemove(one.id) : undefined}
        />
      ))}
      {server.hasMore ? (
        <Button
          variant="secondary"
          title={t('horseWins.showMore')}
          onPress={server.loadMore}
          loading={server.loadingMore}
        />
      ) : null}
    </>
  );
}

/** The canvas's empty Record: the trophy, one line and, for the trainer who added the horse, Add win. */
function EmptyRecord({ onAdd }: { onAdd: (() => void) | undefined }) {
  const { t } = useTranslation();
  return (
    <View className="pt-md">
      <EmptyBlock
        icon="trophy"
        text={t('horses.noWins')}
        action={
          onAdd ? { label: t('horseWins.add'), onPress: onAdd, testID: 'win-add-empty' } : undefined
        }
      />
    </View>
  );
}
