/** Phnom Penh is seven hours ahead of London in winter, all year round. */
const AHEAD = 7 * 60;
const MINUTE = 60_000;
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const PARTS = ["", "¼", "½", "¾"];

const there = (now: number) => new Date(now + AHEAD * MINUTE);

/** How far each hand has turned from twelve, in parts of a full turn. */
export const handsAt = (now: number) => {
  const minutes = ((now / MINUTE + AHEAD) % (12 * 60) + 12 * 60) % (12 * 60);
  return { hour: minutes / 720, minute: (minutes / 60) % 1, second: minutes % 1 };
};
export type Hands = ReturnType<typeof handsAt>;

/** What a person would say, like "7:42 pm, Friday". */
export const sayTime = (now: number) => {
  const date = there(now);
  const hours = date.getUTCHours();
  const minutes = String(date.getUTCMinutes()).padStart(2, "0");
  return `${hours % 12 || 12}:${minutes} ${hours < 12 ? "am" : "pm"}, ${DAYS[date.getUTCDay()]}`;
};

/** The same moment for computers. */
export const stampTime = (now: number) => `${there(now).toISOString().slice(0, 16)}+07:00`;

/** `offset` is what the visitor's Date gives: minutes behind London. */
export const sayGap = (offset: number) => {
  const minutes = AHEAD + offset;
  if (minutes === 0) return "at the same time as you";
  const long = Math.abs(minutes);
  const hours = `${Math.floor(long / 60) || ""}${PARTS[Math.round((long % 60) / 15) % 4]}`;
  return `${hours} ${long > 60 ? "hours" : "hour"} ${minutes > 0 ? "ahead of" : "behind"} you`;
};
