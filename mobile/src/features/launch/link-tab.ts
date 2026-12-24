/**
 * The members' tab each page belongs to when a link opens it; pages not listed belong to Updates,
 * where a plain link puts them anyway. A trainer has no Trainers tab, so that page sends them on.
 */
const TAB_OF_PAGE: Record<string, string> = {
  races: '(races)',
  race: '(races)',
  trainers: '(trainers)',
  community: '(trainers)',
  horses: '(horses)',
  horse: '(horses)',
  account: '(account)',
  settings: '(account)',
  language: '(account)',
  contact: '(account)',
  'change-password': '(account)',
  'delete-account': '(account)',
  'edit-profile': '(account)',
  'admin-members': '(account)',
  'admin-member': '(account)',
  'admin-invite': '(account)',
  'admin-name': '(account)',
  'admin-delete': '(account)',
  'admin-record': '(account)',
  'admin-reports': '(account)',
  'admin-report': '(account)',
};

const MEMBERS_PAGE = /\/members\/([a-z-]+)(?=[/?#]|$)/;

/**
 * Names the tab in a link into the members' area, so a horse opens in Horses with the Horses list
 * under it, and Settings pages in Account. Without it every link opens in the Updates tab.
 */
export function linkInTab(path: string): string {
  return path.replace(MEMBERS_PAGE, (whole, page: string) => {
    const tab = TAB_OF_PAGE[page];
    return tab ? `/members/${tab}/${page}` : whole;
  });
}
