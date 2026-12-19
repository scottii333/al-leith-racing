type RowAccessInput = {
  kind: 'link' | 'external' | 'action';
  choice: boolean;
  selected: boolean | undefined;
};

type RowAccess = {
  role: 'link' | 'button' | 'radio';
  state: { selected: boolean } | { checked: boolean } | undefined;
};

/** What a screen reader hears of a row: a choice is a radio that is checked, a page row a link or a button. */
export function rowAccess({ kind, choice, selected }: RowAccessInput): RowAccess {
  if (choice) return { role: 'radio', state: { checked: selected === true } };
  return {
    role: kind === 'external' ? 'link' : 'button',
    state: selected === undefined ? undefined : { selected },
  };
}
