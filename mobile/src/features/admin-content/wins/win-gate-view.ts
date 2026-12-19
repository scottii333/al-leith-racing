type GateAsk = {
  adding: boolean;
  /** The id from the link, or nothing when it is not one our server makes. */
  id: string | undefined;
  /** Whether the wins are known, and whether the one in the link is among them. */
  loaded: boolean;
  found: boolean;
  slow: boolean;
  failed: boolean;
};

/** What the sheet shows: the editor, "not found", the problem, the shapes, or nothing for the first 0.3 seconds. */
export function winGateView(ask: GateAsk) {
  const { adding, id, loaded, found, slow, failed } = ask;
  if (loaded && (adding || found)) return 'editor' as const;
  if (!adding && (id === undefined || loaded)) return 'not-found' as const;
  if (failed) return 'problem' as const;
  return slow ? ('shimmer' as const) : ('quiet' as const);
}
