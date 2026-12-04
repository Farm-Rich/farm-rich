/**
 * Currency & Africa/Lagos (WAT, UTC+1) Timezone Formatting Helpers.
 *
 * All monetary math strictly uses integer Kobo (*Kobo) to eliminate floating-point drift.
 * Nigeria (Africa/Lagos) observes UTC+1 year-round with no Daylight Saving Time.
 */

const WAT_OFFSET_MS = 60 * 60 * 1000; // UTC+1
const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Formats integer Kobo into Nigerian Naira with comma separators (e.g., 1800000 -> "₦18,000").
 */
export function formatKoboToNaira(amountKobo: number): string {
  const safeKobo = Math.trunc(amountKobo);
  const isNegative = safeKobo < 0;
  const absKobo = Math.abs(safeKobo);
  const wholeNaira = Math.floor(absKobo / 100);
  const remainderKobo = absKobo % 100;

  const formattedWhole = wholeNaira.toLocaleString("en-NG");
  const suffix =
    remainderKobo > 0 ? `.${String(remainderKobo).padStart(2, "0")}` : "";

  return `${isNegative ? "-" : ""}₦${formattedWhole}${suffix}`;
}

/**
 * Formats raw user numeric input with live comma separators (e.g., "18500" -> "18,500").
 */
export function formatNairaInput(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  const normalized = digits.replace(/^0+(?=\d)/, "");
  return Number(normalized).toLocaleString("en-NG");
}

/**
 * Converts integer Kobo into a comma-formatted Naira input string (e.g., 1850000 -> "18,500").
 */
export function formatKoboToNairaInput(amountKobo: number): string {
  const wholeNaira = Math.max(0, Math.round(amountKobo / 100));
  return wholeNaira.toLocaleString("en-NG");
}

/**
 * Parses a comma-formatted Naira input string strictly into integer Kobo (e.g., "18,500" -> 1850000).
 */
export function parseNairaInputToKobo(formatted: string): number {
  const digits = formatted.replace(/\D/g, "");
  if (!digits) return 0;
  return Number.parseInt(digits, 10) * 100;
}

/**
 * Computes the next Thursday 18:00:00 WAT (Africa/Lagos, UTC+1) cutoff Date in UTC epoch time.
 */
export function getNextThursdayCutoffWAT(referenceDate: Date = new Date()): Date {
  // Shift epoch by +1h so UTC getters represent Africa/Lagos wall-clock fields
  const watNow = new Date(referenceDate.getTime() + WAT_OFFSET_MS);

  const watYear = watNow.getUTCFullYear();
  const watMonth = watNow.getUTCMonth();
  const watDate = watNow.getUTCDate();
  const watDay = watNow.getUTCDay(); // 0=Sun ... 4=Thu ... 6=Sat

  let daysUntilThursday = (4 - watDay + 7) % 7;

  // Candidate Thursday at 18:00:00 WAT (which is 17:00:00 UTC)
  let targetUtcMs = Date.UTC(
    watYear,
    watMonth,
    watDate + daysUntilThursday,
    17,
    0,
    0,
    0
  );

  if (targetUtcMs <= referenceDate.getTime()) {
    daysUntilThursday += 7;
    targetUtcMs = Date.UTC(
      watYear,
      watMonth,
      watDate + daysUntilThursday,
      17,
      0,
      0,
      0
    );
  }

  return new Date(targetUtcMs);
}

export interface CountdownParts {
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
  totalMs: number;
  formatted: string;
}

/**
 * Computes zero-padded countdown components relative to a Thursday 6:00 PM WAT cutoff.
 */
export function getCutoffCountdownParts(
  targetUtcDate: Date,
  now: Date = new Date()
): CountdownParts {
  const diff = Math.max(0, targetUtcDate.getTime() - now.getTime());
  const days = String(Math.floor(diff / MS_PER_DAY)).padStart(2, "0");
  const hours = String(Math.floor((diff / (1000 * 60 * 60)) % 24)).padStart(
    2,
    "0"
  );
  const minutes = String(Math.floor((diff / (1000 * 60)) % 60)).padStart(2, "0");
  const seconds = String(Math.floor((diff / 1000) % 60)).padStart(2, "0");

  return {
    days,
    hours,
    minutes,
    seconds,
    totalMs: diff,
    formatted: `${days}d : ${hours}h : ${minutes}m : ${seconds}s`,
  };
}

/**
 * Generates formatted upcoming delivery dates (e.g., "Sat, Dec 5") anchored strictly
 * after the next open Thursday 6:00 PM WAT cycle cut-off.
 */
export function getUpcomingCycleDates(
  dayOfWeek: "SATURDAY" | "WEDNESDAY",
  weeks: number = 4,
  referenceDate: Date = new Date()
): { label: string; isoDate: string; cutoffIso: string }[] {
  const cutoff = getNextThursdayCutoffWAT(referenceDate);
  // Saturday is +2 days after Thursday; Wednesday is +6 days after Thursday
  const offsetDays = dayOfWeek === "SATURDAY" ? 2 : 6;
  const firstDeliveryMs = cutoff.getTime() + offsetDays * MS_PER_DAY;

  const formatter = new Intl.DateTimeFormat("en-NG", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "Africa/Lagos",
  });

  return Array.from({ length: weeks }, (_, idx) => {
    const deliveryDate = new Date(firstDeliveryMs + idx * 7 * MS_PER_DAY);
    const weekCutoff = new Date(cutoff.getTime() + idx * 7 * MS_PER_DAY);
    const watDate = new Date(deliveryDate.getTime() + WAT_OFFSET_MS);
    const isoDate = `${watDate.getUTCFullYear()}-${String(
      watDate.getUTCMonth() + 1
    ).padStart(2, "0")}-${String(watDate.getUTCDate()).padStart(2, "0")}`;

    return {
      label: formatter.format(deliveryDate),
      isoDate,
      cutoffIso: weekCutoff.toISOString(),
    };
  });
}

/**
 * Checks whether a fulfilment instance's Thursday 6:00 PM WAT cut-off is still open.
 */
export function isBeforeCutoffWAT(
  cutoffIso: string,
  now: Date = new Date()
): boolean {
  const cutoffMs = Date.parse(cutoffIso);
  if (Number.isNaN(cutoffMs)) return false;
  return now.getTime() < cutoffMs;
}

/**
 * Normalizes Nigerian mobile input for a +234 prefixed field:
 * strips leading "+234", "234", or "0", removes non-digits, caps at 10 digits,
 * and formats as "803 555 0194".
 */
export function normalizeNigerianPhone(raw: string): string {
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("234") && digits.length > 10) {
    digits = digits.slice(3);
  }
  if (digits.startsWith("0")) {
    digits = digits.slice(1);
  }
  digits = digits.slice(0, 10);

  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)} ${digits.slice(3)}`;
  return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
}
