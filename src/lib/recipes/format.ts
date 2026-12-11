/** Adds who the push reached to a publish / roll-out message ("… · 9 baristas notified"). */
export function withNotified(message: string, notifiedCount: number | null | undefined): string {
  if (!notifiedCount) return message;
  return `${message} · ${notifiedCount} barista${notifiedCount === 1 ? "" : "s"} notified`;
}
