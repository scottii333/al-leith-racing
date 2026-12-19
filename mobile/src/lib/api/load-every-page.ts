/** Asks for page after page until the last one, so a comment added at the very end is in the list. */
export async function loadEveryPage(
  fetchNext: () => Promise<{ hasNextPage: boolean }>,
): Promise<void> {
  let more = true;
  while (more) more = (await fetchNext()).hasNextPage;
}
