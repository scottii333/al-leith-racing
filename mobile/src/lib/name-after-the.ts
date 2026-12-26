/** For English sentences that already say "the", so "The Ghaf Tree Stakes" never reads "the The". */
export function nameAfterThe(name: string): string {
  return name.replace(/^the /i, '');
}
