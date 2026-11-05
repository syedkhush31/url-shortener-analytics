const express = require("express");
const cors = require("cors");

const { redirectUrl } = require("./controllers/urlController");
const urlRoutes = require("./routes/urlRoutes");

const app = express();

// Needed to read the real client IP behind a proxy (rate limit, ip_hash)
if (process.env.TRUST_PROXY) {
  const value = process.env.TRUST_PROXY;
  app.set("trust proxy", /^\d+$/.test(value) ? Number(value) : value);
}

app.use(cors());
app.use(express.json());

// Home Route
app.get("/", (req, res) => {
  res.send("URL Shortener API is running...");
});

// Browsers request these automatically; don't treat them as short codes
app.get(["/favicon.ico", "/robots.txt"], (req, res) => {
  res.status(204).end();
});

// API Routes
app.use("/api", urlRoutes);

// Unknown API routes
app.use("/api", (req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

// Redirect Route
app.get("/:shortCode", redirectUrl);

// Malformed JSON bodies and other unexpected errors
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);

  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON in request body",
    });
  }

  console.error(err);

  res.status(500).json({
    success: false,
    message: "Internal Server Error",
  });
});

module.exports = app;
