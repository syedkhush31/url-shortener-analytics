const pad = (n) => String(n).padStart(2, "0");

// SQL queries group clicks by calendar day in this same time zone
const TIME_ZONE = Intl.DateTimeFormat().resolvedOptions().timeZone;

// Local calendar day as YYYY-MM-DD (matches to_char in SQL queries)
const dayKey = (date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

// Start of the day that is (days - 1) days before today, i.e. a window of
// `days` calendar days that includes today.
const startOfWindow = (days) => {
  const d = startOfToday();
  d.setDate(d.getDate() - (days - 1));
  return d;
};

// Day keys from `start` through today, oldest first
const dayRange = (start) => {
  const keys = [];
  const cursor = new Date(start);
  cursor.setHours(0, 0, 0, 0);
  const end = startOfToday();

  while (cursor <= end) {
    keys.push(dayKey(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }

  return keys;
};

// Turn sparse [{ date, clicks }] rows into a zero-filled series
const fillDays = (rows, keys) => {
  const counts = new Map(rows.map((row) => [row.date, Number(row.clicks)]));

  return keys.map((date) => ({ date, clicks: counts.get(date) || 0 }));
};

module.exports = { TIME_ZONE, dayKey, startOfToday, startOfWindow, dayRange, fillDays };
