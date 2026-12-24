export type ScreenStack = {
  key?: string;
  index?: number;
  routes: readonly { name: string; state?: ScreenStack }[];
};

/** The stack that holds the members' area; the router wraps the app's own stack in one of its own. */
function stackWithMembers(root: ScreenStack | undefined): ScreenStack | undefined {
  for (let stack = root; stack; stack = stack.routes[0]?.state) {
    if (stack.routes.some((route) => route.name === 'members')) return stack;
  }
  return undefined;
}

/**
 * For a page asked for from outside the app: what closes everything over the open members' area, such
 * as the public pages, so its page opens there and not in a second one. Undefined if nothing must close.
 */
export function closeOverMembers(path: string, root: ScreenStack | undefined) {
  const stack = path.startsWith('/members/') ? stackWithMembers(root) : undefined;
  if (!stack) return undefined;
  const members = stack.routes.map((route) => route.name).lastIndexOf('members');
  const count = (stack.index ?? stack.routes.length - 1) - members;
  return count > 0 ? { type: 'POP', payload: { count }, target: stack.key } : undefined;
}
