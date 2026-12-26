/** The month it is where the owner is (Ho Chi Minh City); pages are rendered for each request, so it follows the calendar. */
export function currentMonth(): { readonly year: number; readonly month: number } {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: 'numeric',
  }).formatToParts(new Date());
  const part = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return { year: part('year'), month: part('month') };
}
