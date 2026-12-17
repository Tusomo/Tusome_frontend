/**
 * Locale- and timezone-stable date formatting for server-rendered pages.
 *
 * Pinning the zone keeps the server and the browser byte-identical. Without it,
 * `Intl.DateTimeFormat` falls back to the runtime's zone, so a UTC production
 * server renders a different string than the visitor's browser and React throws
 * hydration error #418. Uganda runs on East Africa Time (UTC+3, no DST).
 */
const TIME_ZONE = "Africa/Kampala";

const DATE_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: TIME_ZONE,
});

const DATETIME_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: TIME_ZONE,
});

function toTimestamp(value: string | null | undefined): number | null {
  if (!value) return null;
  const timestamp = Date.parse(value);
  return Number.isNaN(timestamp) ? null : timestamp;
}

export function formatDate(value: string | null | undefined): string {
  const timestamp = toTimestamp(value);
  return timestamp === null ? "—" : DATE_FORMATTER.format(timestamp);
}

export function formatDateTime(value: string | null | undefined): string {
  const timestamp = toTimestamp(value);
  return timestamp === null ? "Never" : DATETIME_FORMATTER.format(timestamp);
}

/** Money is reported by the API as a decimal string; never assume a symbol. */
export function formatMoney(amount: string | number, currency = "UGX"): string {
  const value = typeof amount === "number" ? amount : Number.parseFloat(amount);
  if (Number.isNaN(value)) return `${currency} —`;
  return `${currency} ${value.toLocaleString("en-GB", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/** Group a wallet number for display: ``256700000000`` → ``+256 700 000 000``. */
export function formatPhone(value: string | null | undefined): string {
  const raw = (value ?? "").trim();
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "—";
  if (digits.length <= 10) return raw;
  const country = digits.slice(0, 3);
  const rest = digits.slice(3).replace(/(\d{3})(?=\d)/g, "$1 ");
  return `+${country} ${rest}`;
}

/** Short "Mon 12 May · 14:00" style label for class schedules. */
export function formatClassTime(start: string, end: string | null | undefined): string {
  const startAt = toTimestamp(start);
  if (startAt === null) return "Date to be confirmed";
  const endAt = toTimestamp(end);
  const day = new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: TIME_ZONE,
  }).format(startAt);
  const clock = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TIME_ZONE,
  }).format(startAt);
  if (endAt === null) return `${day} · ${clock}`;
  const endClock = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TIME_ZONE,
  }).format(endAt);
  return `${day} · ${clock}–${endClock}`;
}

/**
 * Time-aware greeting computed on the server.
 *
 * Pinning the zone (instead of reading the runtime's clock zone) keeps the
 * server render and the browser hydration byte-identical, so the dashboard
 * never trips React hydration error #418 around midnight.
 */
export function greetingForNow(now: Date = new Date()): string {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      hourCycle: "h23",
      timeZone: TIME_ZONE,
    }).format(now),
  );
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

