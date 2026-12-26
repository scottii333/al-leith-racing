/** A name for a sentence that already says "the", so "The Ghaf Tree Stakes" never reads "the The". */
export function nameAfterThe(name: string): string {
  return name.replace(/^The /, '');
}
