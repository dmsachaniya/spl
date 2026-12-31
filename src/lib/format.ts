const ist = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", ...o });

const DAY_MONTH = ist({ day: "numeric", month: "short" });
const WEEKDAY = ist({ weekday: "short" });
const WEEKDAY_LONG = ist({ weekday: "long" });
const LONG = ist({ day: "numeric", month: "long" });
const CLOCK = ist({ hour: "numeric", minute: "2-digit", hour12: true });

export const dayMonth = (iso: string) => DAY_MONTH.format(new Date(iso));
export const weekday = (iso: string) => WEEKDAY.format(new Date(iso));
export const longDay = (iso: string) => `${WEEKDAY_LONG.format(new Date(iso))}, ${LONG.format(new Date(iso))}`;
/** "7 am", "2:30 pm", "12 noon". */
export const clock = (iso: string) =>
  CLOCK.format(new Date(iso)).replace(/\s?([ap])\.?m\.?/i, (_, p) => ` ${p.toLowerCase()}m`).replace(":00", "").replace("12 pm", "12 noon");
/** "7 to 10 am", "12 noon to 2:30 pm". */
export const span = (from: string, to: string) => {
  const [a, b] = [clock(from), clock(to)];
  return `${a.slice(-3) === b.slice(-3) ? a.slice(0, -3) : a} to ${b}`;
};
export const signed = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${Math.abs(n).toFixed(2)}`;
