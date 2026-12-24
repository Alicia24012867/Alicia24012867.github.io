/** The calendar day a text is dated. It is the writer's own, wherever it is read. */
const dayOf = (date: string, year: boolean) => {
  const [y, month, day] = date.slice(0, 10).split('-').map(Number);
  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    year: year ? 'numeric' : undefined,
    timeZone: 'UTC',
  }).format(Date.UTC(y, month - 1, day));
};

/** Such as "Oct 3, 2026". */
export const fullDay = (date: string) => dayOf(date, true);

/** Such as "Oct 3", with the year once it is not this year. */
export const postDay = (date: string, now: Date) =>
  dayOf(date, Number(date.slice(0, 4)) !== now.getFullYear());
