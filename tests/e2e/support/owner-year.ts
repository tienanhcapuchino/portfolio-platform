/** The year it is where the owner is (Ho Chi Minh City): the copyright line of the site and the admin follows it. */
export function ownerYear(now: Date = new Date()): number {
  return Number(
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric' }).format(now),
  );
}
