import { View } from 'react-native';

import { MoreMenu, type MoreAction } from '@/components/ui/more-menu';
import { useOpenScreen } from '@/hooks/use-open-screen';
import { useTranslation } from '@/i18n';

import { editUpdateHref } from './edit-update-href';
import { useConfirmRemoveUpdate } from './use-remove-update';

type OwnUpdateMenuProps = { id: string; edge: number };

/** The trainer's "…" on their own update in the feed: Edit update, then Remove update in red. */
export function OwnUpdateMenu({ id, edge }: OwnUpdateMenuProps) {
  const { t } = useTranslation();
  const openScreen = useOpenScreen();
  const confirmRemove = useConfirmRemoveUpdate(id);
  const actions: MoreAction[] = [
    { id: 'edit', label: t('editUpdate.menuEdit'), icon: 'pencil' },
    { id: 'remove', label: t('editUpdate.menuRemove'), icon: 'trash', destructive: true },
  ];
  const choose = (action: string) => {
    if (action === 'edit') openScreen(editUpdateHref(id));
    if (action === 'remove') confirmRemove();
  };
  return (
    <View style={{ paddingEnd: edge }}>
      <MoreMenu
        label={t('profile.more')}
        actions={actions}
        onSelect={choose}
        testID="own-update-more"
      />
    </View>
  );
}
