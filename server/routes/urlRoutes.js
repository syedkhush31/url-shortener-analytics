const express = require("express");
const router = express.Router();

const {
  shortenUrl,
  getAllUrls,
  getUrlById,
  updateUrl,
  getUrlAnalytics,
  deleteUrl,
} = require("../controllers/urlController");
const { getStats } = require("../controllers/statsController");
const { shortenLimiter } = require("../middleware/rateLimiter");

router.post("/shorten", shortenLimiter, shortenUrl);

router.get("/urls", getAllUrls);

router.get("/urls/:id", getUrlById);

router.patch("/urls/:id", updateUrl);

router.get("/urls/:id/analytics", getUrlAnalytics);

router.delete("/urls/:id", deleteUrl);

router.get("/stats", getStats);

module.exports = router;
