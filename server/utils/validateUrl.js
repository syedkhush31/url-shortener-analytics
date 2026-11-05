const ALLOWED_PROTOCOLS = ["http:", "https:"];
const MAX_URL_LENGTH = 2048;

const RESERVED_ALIASES = [
  "api",
  "dashboard",
  "links",
  "assets",
  "favicon.ico",
  "robots.txt",
];

const PRIVATE_IPV4 =
  /^(127\.|10\.|0\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/;

// Resolve the public base URL used to build short links.
// Returns { baseUrl } or { error }.
const getBaseUrl = () => {
  const raw = (process.env.BASE_URL || "").trim();

  if (!raw) {
    if (process.env.NODE_ENV === "production") {
      return { error: "BASE_URL is not configured on the server" };
    }
    // Safe local fallback for development
    return { baseUrl: `http://localhost:${process.env.PORT || 5000}` };
  }

  try {
    const parsed = new URL(raw);

    if (!ALLOWED_PROTOCOLS.includes(parsed.protocol)) {
      return { error: "BASE_URL must start with http:// or https://" };
    }

    return { baseUrl: raw.replace(/\/+$/, "") };
  } catch {
    return { error: "BASE_URL is not a valid URL" };
  }
};

// Validate a destination URL.
// Returns { url } (trimmed) or { error }.
const validateDestination = (value) => {
  if (value === undefined || value === null || value === "") {
    return { error: "URL is required" };
  }

  if (typeof value !== "string") {
    return { error: "URL must be a string" };
  }

  const url = value.trim();

  if (url.length > MAX_URL_LENGTH) {
    return { error: `URL must not exceed ${MAX_URL_LENGTH} characters.` };
  }

  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return { error: "Please enter a valid URL" };
  }

  if (!ALLOWED_PROTOCOLS.includes(parsed.protocol)) {
    return { error: "Only http:// and https:// URLs are allowed" };
  }

  if (parsed.username || parsed.password) {
    return { error: "URLs containing credentials are not allowed" };
  }

  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, "");

  // Links pointing at this service itself would create redirect loops
  const { baseUrl } = getBaseUrl();
  let ownHost = null;
  try {
    ownHost = new URL(baseUrl).host.toLowerCase();
  } catch {
    // BASE_URL problems are reported by the callers via getBaseUrl
  }

  if (ownHost && parsed.host.toLowerCase() === ownHost) {
    return { error: "You cannot shorten a link to this service" };
  }

  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host === "::1" ||
    host === "::" ||
    PRIVATE_IPV4.test(host)
  ) {
    return { error: "Links to local or private addresses are not allowed" };
  }

  return { url };
};

const validateAlias = (value) => {
  if (value === undefined || value === null || value === "") {
    return { alias: null };
  }

  if (typeof value !== "string") {
    return { error: "Custom alias must be a string" };
  }

  const alias = value.trim();

  if (!alias) return { alias: null };

  if (!/^[a-zA-Z0-9-_]+$/.test(alias)) {
    return {
      error:
        "Custom alias can only contain letters, numbers, hyphens, and underscores",
    };
  }

  if (alias.length < 3 || alias.length > 50) {
    return { error: "Custom alias must be between 3 and 50 characters" };
  }

  if (RESERVED_ALIASES.includes(alias.toLowerCase())) {
    return { error: "This alias is reserved. Please choose another one" };
  }

  return { alias };
};

const validateTitle = (value) => {
  if (value === undefined || value === null) return { title: null };

  if (typeof value !== "string") {
    return { error: "Title must be a string" };
  }

  const title = value.trim();

  if (title.length > 255) {
    return { error: "Title must not exceed 255 characters" };
  }

  return { title: title || null };
};

// Accepts an ISO date string or empty/null. Returns { expiresAt } or { error }.
const validateExpiry = (value) => {
  if (value === undefined || value === null || value === "") {
    return { expiresAt: null };
  }

  if (typeof value !== "string") {
    return { error: "Expiry must be a date string" };
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return { error: "Expiry date is not valid" };
  }

  if (date.getTime() <= Date.now()) {
    return { error: "Expiry date must be in the future" };
  }

  return { expiresAt: date };
};

module.exports = {
  getBaseUrl,
  validateDestination,
  validateAlias,
  validateTitle,
  validateExpiry,
};
