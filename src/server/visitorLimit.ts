const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const PER_MINUTE = 10;
const PER_DAY = 40;
/** From everyone together, for an attack from many addresses at once. */
const TOTAL_PER_MINUTE = 30;
/** Keeps memory small, even if an attack uses many addresses. */
const MAX_VISITORS = 5_000;

/**
 * Limits how much can be asked, by one visitor and by everyone. It lives in memory, so each running copy
 * of the function counts for itself: the Vercel Firewall rule is the outer wall.
 */
export const visitorLimit = (now: () => number = Date.now) => {
  /** When each visitor's questions were asked. Most recent visitor last. */
  const visitors = new Map<string, number[]>();
  let total: number[] = [];

  const allow = (visitor: string) => {
    const time = now();
    const asked = (visitors.get(visitor) ?? []).filter((at) => time - at < DAY);
    const lastMinute = asked.filter((at) => time - at < MINUTE);
    total = total.filter((at) => time - at < MINUTE);
    const allowed =
      asked.length < PER_DAY &&
      lastMinute.length < PER_MINUTE &&
      total.length < TOTAL_PER_MINUTE;
    if (allowed) {
      asked.push(time);
      total.push(time);
    }

    visitors.delete(visitor);
    visitors.set(visitor, asked);
    if (visitors.size > MAX_VISITORS) {
      visitors.delete(visitors.keys().next().value!);
    }
    return allowed;
  };
  return Object.assign(allow, { size: () => visitors.size });
};

/** The first half of an IPv6 address, which belongs to one connection. */
const network = (address: string) => {
  const [start, end] = address.split("::");
  const before = start ? start.split(":") : [];
  const after = end ? end.split(":") : [];
  const gap = Math.max(0, 8 - before.length - after.length);
  return [...before, ...Array<string>(gap).fill("0"), ...after]
    .slice(0, 4)
    .map((part) => part.replace(/^0+(?=.)/, "").toLowerCase())
    .join(":");
};

/** Who is asking. Vercel sets this header itself, so it can't be faked. */
export const visitorOf = (headers: Headers) => {
  const address = headers.get("x-vercel-forwarded-for")?.trim();
  if (!address) return "unknown";
  if (address.includes(".")) return address.replace(/^::ffff:/i, "");
  return network(address);
};
