// Only what is used here, written out because Nest 12 does not ship Express's types.
interface Response {
  setHeader(name: string, value: string): void;
}

// An answer is for the person who asked, so nothing between the server and the phone may keep a copy.
// It runs before everything else, so refusals and errors carry it too; only a good GET /content answer replaces it.
export function noStore(
  _request: unknown,
  response: Response,
  next: () => void,
) {
  response.setHeader('Cache-Control', 'no-store');
  next();
}
