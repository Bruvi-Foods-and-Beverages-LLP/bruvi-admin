const part = (now: Date, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", ...options }).format(now);

/** Today in India, where the stores are, whatever the clock of this computer or server says. */
export function istToday(now = new Date()) {
  const [year, month, day] = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(now).split("-").map(Number);
  return {
    year,
    /** 1–12 */
    month,
    day,
    daysInMonth: new Date(Date.UTC(year, month, 0)).getUTCDate(),
    monthYear: `${part(now, { month: "long" })} ${year}`,
    /** "Fri 2 Oct" */
    short: `${part(now, { weekday: "short" })} ${day} ${part(now, { month: "short" })}`,
    /** "Friday, 2 October" */
    long: `${part(now, { weekday: "long" })}, ${day} ${part(now, { month: "long" })}`,
  };
}
