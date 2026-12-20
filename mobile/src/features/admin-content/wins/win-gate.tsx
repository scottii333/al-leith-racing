import { useRouter } from 'expo-router';
import { View } from 'react-native';

import { LoadProblem } from '@/components/ui/load-problem';
import { ScreenPlaceholder } from '@/components/ui/screen-placeholder';
import { useSlowWait } from '@/hooks/use-slow-wait';
import { useTranslation } from '@/i18n';
import { useAdminWins, winOfId } from '@/lib/api/admin-content-wins';
import { uuid } from '@/lib/api/read';

import { SheetFrame } from '../../admin/sheet-frame';
import { WinEditor } from './win-editor';
import { WinFormShapes } from './win-form-shapes';
import { winGateView } from './win-gate-view';

const WINS = '/members/(account)/admin-content-wins';

/** The sheet's frame with grey shapes where the boxes will be, while the wins first load. */
function Loading({ title, action }: { title: string; action: string }) {
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <SheetFrame
      title={title}
      cancel={t('admin.cancel')}
      onCancel={() => router.back()}
      action={action}
      onAction={() => undefined}
      actionOff
    >
      <WinFormShapes />
    </SheetFrame>
  );
}

/**
 * The editor for the win in a link, or Add win when there is none, once the wins, horses and
 * trainers are known. Opened from the list it is already saved, so the wait shows nothing.
 */
export function WinGate({ winId, adding = false }: { winId?: unknown; adding?: boolean }) {
  const server = useAdminWins();
  const slow = useSlowWait(server.waiting);
  const id = adding ? undefined : uuid(winId);
  const win = winOfId(server.data, id ?? '');
  const view = winGateView({
    adding,
    id,
    loaded: server.data !== undefined,
    found: win !== undefined,
    slow,
    failed: server.failed,
  });
  if (view === 'editor' && server.data) {
    return <WinEditor key={win?.id} win={win} data={server.data} reload={server.reload} />;
  }
  return <GateBody view={view} adding={adding} retry={server.reload} />;
}

/** Everything but the editor: "not found", the problem, the shapes, or nothing yet. */
function GateBody(props: {
  view: ReturnType<typeof winGateView>;
  adding: boolean;
  retry: () => unknown;
}) {
  const { view, adding, retry } = props;
  const { t } = useTranslation();
  const title = t(adding ? 'adminContent.wins.new' : 'adminContent.wins.edit');
  if (view === 'not-found') {
    return (
      <ScreenPlaceholder
        title={title}
        message={t('adminContent.wins.notFound')}
        back={{ label: t('admin.cancel'), fallback: WINS, sheet: true }}
      />
    );
  }
  if (view === 'problem') {
    return (
      <View className="flex-1 bg-background p-md">
        <LoadProblem title={t('adminContent.wins.cantLoadOne')} onRetry={retry} />
      </View>
    );
  }
  if (view === 'shimmer') {
    return <Loading title={title} action={t(adding ? 'adminContent.wins.add' : 'admin.save')} />;
  }
  return null;
}
