import { getLanguage, getStrings } from '../i18n/language';

const SHOP_TIME_ZONE = 'Asia/Kolkata';

// en-IN keeps Latin digits with lakh grouping (₹1,25,000), which is what
// shopkeepers see on bills and UPI apps, in either language.
const rupeeFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatRupees(paise) {
  return rupeeFormatter.format((paise ?? 0) / 100);
}

export function formatUnit(unit) {
  return getStrings().units[unit] ?? unit;
}

export function formatQuantity(quantity, unit) {
  const amount = Number.isInteger(quantity) ? quantity : quantity.toFixed(1);
  return `${amount} ${formatUnit(unit)}`;
}

export function paymentMethodLabel(method) {
  return getStrings().methods[method] ?? method;
}

// The API sends UTC as "YYYY-MM-DD HH:MM:SS" (SQLite's format), without a zone.
function parseUtc(timestamp) {
  return new Date(`${timestamp.replace(' ', 'T')}Z`);
}

// Dates read naturally in each language: "रविवार, 29 नवंबर" / "Sunday, 29 November".
const formatterCache = new Map();
function formatter(kind) {
  const locale = getLanguage() === 'en' ? 'en-IN' : 'hi-IN';
  const key = `${locale}:${kind}`;
  if (!formatterCache.has(key)) {
    const options = {
      time: { hour: 'numeric', minute: '2-digit' },
      short: { day: 'numeric', month: 'short' },
      long: { weekday: 'long', day: 'numeric', month: 'long' },
    }[kind];
    formatterCache.set(key, new Intl.DateTimeFormat(locale, { timeZone: SHOP_TIME_ZONE, ...options }));
  }
  return formatterCache.get(key);
}

const dayKeyFormatter = new Intl.DateTimeFormat('en-CA', { timeZone: SHOP_TIME_ZONE });
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

// YYYY-MM-DD in shop time; used to group entries by day.
export function shopDayKey(timestamp) {
  return dayKeyFormatter.format(parseUtc(timestamp));
}

function relativeDayName(date) {
  const key = dayKeyFormatter.format(date);
  const { today, yesterday } = getStrings().common;
  if (key === dayKeyFormatter.format(new Date())) return today;
  if (key === dayKeyFormatter.format(new Date(Date.now() - ONE_DAY_MS))) return yesterday;
  return null;
}

export function formatTransactionTime(timestamp) {
  const date = parseUtc(timestamp);
  const day = relativeDayName(date);
  return day ? `${day}, ${formatter('time').format(date)}` : formatter('short').format(date);
}

export function formatTime(timestamp) {
  return formatter('time').format(parseUtc(timestamp));
}

export function formatDayHeading(timestamp) {
  const date = parseUtc(timestamp);
  return relativeDayName(date) ?? formatter('long').format(date);
}

export function formatDateTime(timestamp) {
  const date = parseUtc(timestamp);
  return `${formatter('long').format(date)}, ${formatter('time').format(date)}`;
}

export function formatTodayLong() {
  return formatter('long').format(new Date());
}
