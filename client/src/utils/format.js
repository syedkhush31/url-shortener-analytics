export const formatDate = (value) => {
  if (!value) return "";

  return new Date(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

// "2026-10-07" -> "Oct 7"
export const formatDay = (key) => {
  const [year, month, day] = key.split("-").map(Number);

  return new Date(year, month - 1, day).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
};

export const formatNumber = (value) =>
  Number(value || 0).toLocaleString("en-US");

// "http://localhost:5000/abc" -> "localhost:5000/abc"
export const stripProtocol = (url) => url.replace(/^https?:\/\//, "");

export const getHostname = (url) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};

export const pluralize = (count, word) =>
  `${formatNumber(count)} ${word}${Number(count) === 1 ? "" : "s"}`;

// Text shown under the status badge
export const getExpiryText = (link) => {
  if (!link.expires_at) return "";

  const date = formatDate(link.expires_at);

  return link.status === "expired" ? `Expired ${date}` : `Expires ${date}`;
};

let regionNames = null;

// "AE" -> "United Arab Emirates" (built-in Intl, no flags or extra data)
export const getCountryName = (code) => {
  if (!code || code === "Unknown") return "Unknown";

  try {
    regionNames =
      regionNames || new Intl.DisplayNames(["en"], { type: "region" });
    return regionNames.of(code) || code;
  } catch {
    return code;
  }
};

// "Dubai, United Arab Emirates", "United Arab Emirates" or "Unknown"
export const formatLocation = (click) => {
  const country = getCountryName(click.country);

  if (country === "Unknown") return "Unknown";

  return click.city ? `${click.city}, ${country}` : country;
};

// "Apple iPhone", "Samsung SM-S918B" or the device type ("Desktop")
export const formatDevice = (click) => {
  const name = [click.device_vendor, click.device_model]
    .filter(Boolean)
    .join(" ");

  if (name) return name;

  return click.device_type.charAt(0).toUpperCase() + click.device_type.slice(1);
};

export const formatClickTime = (value) =>
  new Date(value).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

const pad = (n) => String(n).padStart(2, "0");

// ISO string -> value for <input type="datetime-local"> (local time)
export const toLocalInput = (value) => {
  if (!value) return "";

  const d = new Date(value);

  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

// datetime-local value -> ISO string, or null when empty
export const fromLocalInput = (value) =>
  value ? new Date(value).toISOString() : null;

// Current time as a datetime-local value, used for the `min` attribute
export const nowLocalInput = () => toLocalInput(new Date());

export const formatDateTime = (value) => {
  if (!value) return "Never";

  return new Date(value).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
};

// Add https:// when the user pasted a bare domain
export const normalizeUrl = (value) => {
  const trimmed = value.trim();

  return trimmed && !/^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed)
    ? `https://${trimmed}`
    : trimmed;
};
