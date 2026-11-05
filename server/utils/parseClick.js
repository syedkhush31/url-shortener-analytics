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

// Build the data stored for one click from an Express request.
const parseClick = (req) => {
  const userAgent = req.get("user-agent") || "";
  const result = new UAParser(userAgent).getResult();

  const deviceType = ["mobile", "tablet"].includes(result.device.type)
    ? result.device.type
    : "desktop";

  return {
    referrer: getReferrerHost(req.get("referer")),
    userAgent: userAgent.slice(0, 512),
    deviceType,
    browser: (result.browser.name || "Unknown").slice(0, 50),
    os: (result.os.name || "Unknown").slice(0, 50),
    ipHash: hashIp(req.ip),
  };
};

module.exports = { parseClick, hashIp };
