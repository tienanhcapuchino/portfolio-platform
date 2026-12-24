/** The initials of the last two words of the name ("Tiến Anh" gives TA), for the mark of the brand when there is no logo. */
export function markOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters = (words.length > 1 ? words.slice(-2) : words.slice(0, 1)).map(
    (word) => Array.from(word)[0] ?? '',
  );
  return letters.join('').toLocaleUpperCase() || '?';
}
