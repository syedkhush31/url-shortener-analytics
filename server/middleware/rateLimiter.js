const rateLimit = require("express-rate-limit");

const windowMinutes = Number(process.env.RATE_LIMIT_WINDOW_MIN) || 15;
const maxRequests = Number(process.env.RATE_LIMIT_MAX) || 20;

// Limits how many short links one IP can create in a time window
const shortenLimiter = rateLimit({
  windowMs: windowMinutes * 60 * 1000,
  limit: maxRequests,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      message: "Too many links created. Please try again later.",
    });
  },
});

module.exports = { shortenLimiter };
