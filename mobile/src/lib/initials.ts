/** The first letters of a name, shown in place of a missing portrait (as the website does). */
export function initials(name: string): string {
  return name
    .split(' ')
    .filter((word) => /^\p{Lu}/u.test(word))
    .map((word) => word[0])
    .slice(0, 2)
    .join('');
}
