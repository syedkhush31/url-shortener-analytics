const crypto = require("crypto");
const { UAParser } = require("ua-parser-js");

// One-way hash so the raw IP address is never stored
const hashIp = (ip) => {
  const salt = process.env.IP_HASH_SALT || "tinyroute-dev-salt";

  return crypto
    .createHash("sha256")
    .update(`${salt}:${ip || ""}`)
    .digest("hex");
};

const getReferrerHost = (referer) => {
  if (!referer) return null;

  try {
    return new URL(referer).hostname.replace(/^www\./, "").slice(0, 255);
  } catch {
    return null;
  }
};

// Only the country code and city are kept; the IP itself is never stored.
const getLocation = (req) => {
  // Vercel adds the visitor's location to every request
  if (process.env.VERCEL) {
    const city = req.get("x-vercel-ip-city");

    return {
      country: req.get("x-vercel-ip-country")?.slice(0, 2) || null,
      city: city ? decodeURIComponent(city).slice(0, 100) : null,
    };
  }

  // Elsewhere: offline lookup (bundled geoip-lite database). Local and private
  // addresses are not in it, so they come back as nulls ("Unknown" in the UI).
  const geoip = require("geoip-lite");
  const { ip } = req;
  const clean = String(ip || "").replace(/^::ffff:/, "");
  const result = clean ? geoip.lookup(clean) : null;

  return {
    country: result?.country ? result.country.slice(0, 2) : null,
    city: result?.city ? result.city.slice(0, 100) : null,
  };
};

// "en-US,en;q=0.9,ar;q=0.8" -> "en-US"
const getLanguage = (header) => {
  if (!header) return null;

  const first = header.split(",")[0].split(";")[0].trim();

  return /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(first)
    ? first.slice(0, 20)
    : null;
};

// Build the data stored for one click from an Express request.
const parseClick = (req) => {
  const userAgent = req.get("user-agent") || "";
  const result = new UAParser(userAgent).getResult();

  const deviceType = ["mobile", "tablet"].includes(result.device.type)
    ? result.device.type
    : "desktop";

  const { country, city } = getLocation(req);

  return {
    referrer: getReferrerHost(req.get("referer")),
    userAgent: userAgent.slice(0, 512),
    deviceType,
    deviceVendor: result.device.vendor
      ? result.device.vendor.slice(0, 50)
      : null,
    deviceModel: result.device.model ? result.device.model.slice(0, 100) : null,
    browser: (result.browser.name || "Unknown").slice(0, 50),
    os: (result.os.name || "Unknown").slice(0, 50),
    country,
    city,
    language: getLanguage(req.get("accept-language")),
    ipHash: hashIp(req.ip),
  };
};

module.exports = { parseClick, hashIp, getLocation, getLanguage };
