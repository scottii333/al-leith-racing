/** How many of the phone's own prompts the app has open: Face ID, the photo picker, the share sheet. */
let open = 0;

/**
 * Runs something that opens one of the phone's own prompts. An iPhone then calls the app "inactive",
 * the same word as for a person who is leaving, so the app must know the difference (issue #554).
 */
export async function duringSystemPrompt<T>(prompt: () => Promise<T>): Promise<T> {
  open += 1;
  try {
    return await prompt();
  } finally {
    open -= 1;
  }
}

export function systemPromptIsOpen(): boolean {
  return open > 0;
}
