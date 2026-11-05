const db = require("../config/db");
const { nanoid } = require("nanoid");

const MAX_CODE_RETRIES = 5;
const MAX_URL_LENGTH = 2048;
const ALLOWED_PROTOCOLS = ["http:", "https:"];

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

const isDuplicateEntry = (err) =>
  err && (err.code === "ER_DUP_ENTRY" || err.errno === 1062);

// Create Short URL
const shortenUrl = (req, res) => {
  const { original_url, custom_alias } = req.body || {};

  // Validate original URL
  if (original_url === undefined || original_url === null || original_url === "") {
    return res.status(400).json({
      success: false,
      message: "URL is required",
    });
  }

  if (typeof original_url !== "string") {
    return res.status(400).json({
      success: false,
      message: "URL must be a string",
    });
  }

  const originalUrl = original_url.trim();

  if (originalUrl.length > MAX_URL_LENGTH) {
    return res.status(400).json({
      success: false,
      message: `URL must not exceed ${MAX_URL_LENGTH} characters.`,
    });
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(originalUrl);
  } catch {
    return res.status(400).json({
      success: false,
      message: "Please enter a valid URL",
    });
  }

  if (!ALLOWED_PROTOCOLS.includes(parsedUrl.protocol)) {
    return res.status(400).json({
      success: false,
      message: "Only http:// and https:// URLs are allowed",
    });
  }

  if (custom_alias !== undefined && custom_alias !== null) {
    if (typeof custom_alias !== "string") {
      return res.status(400).json({
        success: false,
        message: "Custom alias must be a string",
      });
    }
  }

  // Clean custom alias
  const alias = custom_alias ? custom_alias.trim() : "";

  // Validate custom alias if provided
  if (alias) {
    if (!/^[a-zA-Z0-9-_]+$/.test(alias)) {
      return res.status(400).json({
        success: false,
        message:
          "Custom alias can only contain letters, numbers, hyphens, and underscores",
      });
    }

    if (alias.length < 3 || alias.length > 50) {
      return res.status(400).json({
        success: false,
        message: "Custom alias must be between 3 and 50 characters",
      });
    }
  }

  // Make sure short links can be built before touching the database
  const { baseUrl, error: baseUrlError } = getBaseUrl();

  if (baseUrlError) {
    console.error(`Configuration error: ${baseUrlError}`);

    return res.status(500).json({
      success: false,
      message: "Server configuration error",
    });
  }

  const customAlias = alias || null;

  // The UNIQUE constraints on short_code / custom_alias are the source of
  // truth, so we insert directly and react to ER_DUP_ENTRY. This is safe
  // under concurrent requests (no check-then-insert race).
  const insertSql = `
    INSERT INTO urls
    (original_url, short_code, custom_alias)
    VALUES (?, ?, ?)
  `;

  const attemptInsert = (attempt) => {
    const short_code = customAlias || nanoid(6);

    db.query(insertSql, [originalUrl, short_code, customAlias], (err, result) => {
      if (err) {
        if (isDuplicateEntry(err)) {
          if (customAlias) {
            return res.status(409).json({
              success: false,
              message: "This custom alias is already taken",
            });
          }

          // Random short-code collision: retry with a bounded count
          if (attempt < MAX_CODE_RETRIES) {
            return attemptInsert(attempt + 1);
          }

          console.error(
            `Could not generate a unique short code after ${MAX_CODE_RETRIES} attempts`,
          );

          return res.status(503).json({
            success: false,
            message: "Could not generate a unique short code. Please try again.",
          });
        }

        console.error(err);

        return res.status(500).json({
          success: false,
          message: "Database Error",
        });
      }

      res.json({
        success: true,
        id: result.insertId,
        original_url: originalUrl,
        short_code,
        custom_alias: customAlias,
        short_url: `${baseUrl}/${short_code}`,
      });
    });
  };

  attemptInsert(1);
};

// Redirect using Short Code or Custom Alias
const redirectUrl = (req, res) => {
  const { shortCode } = req.params;

  const sql = `
    SELECT *
    FROM urls
    WHERE short_code = ?
       OR custom_alias = ?
    LIMIT 1
  `;

  db.query(sql, [shortCode, shortCode], (err, results) => {
    if (err) {
      console.error(err);

      return res.status(500).json({
        success: false,
        message: "Database Error",
      });
    }

    if (results.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Short URL not found",
      });
    }

    const url = results[0];

    const updateSql = "UPDATE urls SET clicks = clicks + 1 WHERE id = ?";

    db.query(updateSql, [url.id], (updateErr) => {
      if (updateErr) {
        console.error(updateErr);
      }

      res.redirect(url.original_url);
    });
  });
};

// Get All URLs
const getAllUrls = (req, res) => {
  const sql = `
    SELECT
      id,
      original_url,
      short_code,
      custom_alias,
      clicks,
      created_at
    FROM urls
    ORDER BY id DESC
  `;

  db.query(sql, (err, results) => {
    if (err) {
      console.error(err);

      return res.status(500).json({
        success: false,
        message: "Database Error",
      });
    }

    res.json({
      success: true,
      count: results.length,
      data: results,
    });
  });
};

// Delete URL
const deleteUrl = (req, res) => {
  const { id } = req.params;

  const sql = "DELETE FROM urls WHERE id = ?";

  db.query(sql, [id], (err, result) => {
    if (err) {
      console.error(err);

      return res.status(500).json({
        success: false,
        message: "Database Error",
      });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "URL not found",
      });
    }

    res.json({
      success: true,
      message: "URL deleted successfully",
    });
  });
};

module.exports = {
  shortenUrl,
  redirectUrl,
  getAllUrls,
  deleteUrl,
};
