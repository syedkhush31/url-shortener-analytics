const db = require("../config/db");
const { nanoid } = require("nanoid");

const {
  getBaseUrl,
  validateDestination,
  validateAlias,
  validateTitle,
  validateExpiry,
} = require("../utils/validateUrl");
const { parseClick } = require("../utils/parseClick");
const { notFoundPage, unavailablePage } = require("../utils/pages");
const {
  TIME_ZONE,
  startOfWindow,
  dayRange,
  fillDays,
} = require("../utils/dates");

const MAX_CODE_RETRIES = 5;
const RANGES = { "7d": 7, "30d": 30, all: null };
const MAX_ALL_RANGE_DAYS = 365;
const MAX_RECENT_CLICKS = 50;

const isDuplicateEntry = (err) =>
  err && err.code === "ER_DUP_ENTRY";

const serverError = (res, err) => {
  console.error(err);

  return res.status(500).json({
    success: false,
    message: "Database Error",
  });
};

const configError = (res, error) => {
  console.error(`Configuration error: ${error}`);

  return res.status(500).json({
    success: false,
    message: "Server configuration error",
  });
};

// Parse and validate a numeric :id route parameter
const parseId = (value) => {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
};

const getStatus = (row) => {
  if (!row.is_active) return "disabled";

  if (row.expires_at && new Date(row.expires_at).getTime() <= Date.now()) {
    return "expired";
  }

  return "active";
};

// Shape a urls row for API responses
const formatLink = (row, baseUrl) => ({
  id: row.id,
  title: row.title,
  original_url: row.original_url,
  short_code: row.short_code,
  custom_alias: row.custom_alias,
  short_url: `${baseUrl}/${row.short_code}`,
  clicks: row.clicks,
  expires_at: row.expires_at,
  is_active: Boolean(row.is_active),
  status: getStatus(row),
  created_at: row.created_at,
  updated_at: row.updated_at,
});

const LINK_COLUMNS = `
  id, title, original_url, short_code, custom_alias, clicks,
  expires_at, is_active, created_at, updated_at
`;

const findLinkById = async (id) => {
  const [rows] = await db.query(
    `SELECT ${LINK_COLUMNS} FROM urls WHERE id = ?`,
    [id],
  );

  return rows[0] || null;
};

// Create Short URL
const shortenUrl = async (req, res) => {
  const { original_url, custom_alias, title, expires_at } = req.body || {};

  const destination = validateDestination(original_url);
  if (destination.error) {
    return res.status(400).json({ success: false, message: destination.error });
  }

  const aliasResult = validateAlias(custom_alias);
  if (aliasResult.error) {
    return res.status(400).json({ success: false, message: aliasResult.error });
  }

  const titleResult = validateTitle(title);
  if (titleResult.error) {
    return res.status(400).json({ success: false, message: titleResult.error });
  }

  const expiryResult = validateExpiry(expires_at);
  if (expiryResult.error) {
    return res.status(400).json({ success: false, message: expiryResult.error });
  }

  // Make sure short links can be built before touching the database
  const { baseUrl, error: baseUrlError } = getBaseUrl();
  if (baseUrlError) return configError(res, baseUrlError);

  const customAlias = aliasResult.alias;

  // The UNIQUE constraints on short_code / custom_alias are the source of
  // truth, so we insert directly and react to ER_DUP_ENTRY. This is safe
  // under concurrent requests (no check-then-insert race).
  const insertSql = `
    INSERT INTO urls
    (original_url, short_code, custom_alias, title, expires_at)
    VALUES (?, ?, ?, ?, ?)
  `;

  try {
    for (let attempt = 1; attempt <= MAX_CODE_RETRIES; attempt++) {
      const shortCode = customAlias || nanoid(6);

      try {
        const [result] = await db.query(insertSql, [
          destination.url,
          shortCode,
          customAlias,
          titleResult.title,
          expiryResult.expiresAt,
        ]);

        const link = await findLinkById(result.insertId);

        return res.status(201).json({
          success: true,
          message: "Short URL created successfully",
          data: formatLink(link, baseUrl),
        });
      } catch (err) {
        if (!isDuplicateEntry(err)) throw err;

        if (customAlias) {
          return res.status(409).json({
            success: false,
            message: "This custom alias is already taken",
          });
        }
        // Random short-code collision: loop and retry with a new code
      }
    }

    console.error(
      `Could not generate a unique short code after ${MAX_CODE_RETRIES} attempts`,
    );

    return res.status(503).json({
      success: false,
      message: "Could not generate a unique short code. Please try again.",
    });
  } catch (err) {
    return serverError(res, err);
  }
};

// Record one click and bump the running total.
const logClick = async (urlId, click) => {
  await db.query(
    `INSERT INTO clicks
      (url_id, clicked_at, referrer, user_agent, device_type, device_vendor,
       device_model, browser, os, country, city, language, ip_hash)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      urlId,
      new Date(),
      click.referrer,
      click.userAgent,
      click.deviceType,
      click.deviceVendor,
      click.deviceModel,
      click.browser,
      click.os,
      click.country,
      click.city,
      click.language,
      click.ipHash,
    ],
  );

  await db.query("UPDATE urls SET clicks = clicks + 1 WHERE id = ?", [urlId]);
};

// Redirect using Short Code or Custom Alias
const redirectUrl = async (req, res) => {
  const { shortCode } = req.params;

  try {
    const [rows] = await db.query(
      `SELECT id, original_url, expires_at, is_active
       FROM urls
       WHERE short_code = ? OR custom_alias = ?
       LIMIT 1`,
      [shortCode, shortCode],
    );

    if (rows.length === 0) {
      return res.status(404).type("html").send(notFoundPage());
    }

    const url = rows[0];
    const status = getStatus(url);

    if (status !== "active") {
      return res.status(410).type("html").send(unavailablePage(status));
    }

    // Save the click first: serverless hosts such as Vercel can stop the
    // process once the response is sent. A failure never blocks the visitor.
    try {
      await logClick(url.id, parseClick(req));
    } catch (err) {
      console.error("Failed to log click:", err.message);
    }

    res.redirect(url.original_url);
  } catch (err) {
    console.error(err);

    return res
      .status(500)
      .type("html")
      .send(unavailablePage("error"));
  }
};

// Get All URLs (with a 7-day sparkline for each link)
const getAllUrls = async (req, res) => {
  const { baseUrl, error: baseUrlError } = getBaseUrl();
  if (baseUrlError) return configError(res, baseUrlError);

  try {
    const since = startOfWindow(7);
    const keys = dayRange(since);

    const [[links], [daily]] = await Promise.all([
      db.query(`SELECT ${LINK_COLUMNS} FROM urls ORDER BY id DESC`),
      db.query(
        `SELECT url_id, to_char(clicked_at AT TIME ZONE '${TIME_ZONE}', 'YYYY-MM-DD') AS date, COUNT(*) AS clicks
         FROM clicks
         WHERE clicked_at >= ?
         GROUP BY url_id, date`,
        [since],
      ),
    ]);

    const perUrl = new Map();
    daily.forEach((row) => {
      if (!perUrl.has(row.url_id)) perUrl.set(row.url_id, []);
      perUrl.get(row.url_id).push(row);
    });

    const data = links.map((row) => ({
      ...formatLink(row, baseUrl),
      sparkline: fillDays(perUrl.get(row.id) || [], keys).map((d) => d.clicks),
    }));

    res.json({
      success: true,
      message: "URLs fetched successfully",
      data,
    });
  } catch (err) {
    return serverError(res, err);
  }
};

// Get one URL with its totals
const getUrlById = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    return res.status(400).json({ success: false, message: "Invalid URL id" });
  }

  const { baseUrl, error: baseUrlError } = getBaseUrl();
  if (baseUrlError) return configError(res, baseUrlError);

  try {
    const link = await findLinkById(id);

    if (!link) {
      return res.status(404).json({ success: false, message: "URL not found" });
    }

    const [[totals]] = await db.query(
      `SELECT
         COUNT(*) FILTER (WHERE clicked_at >= ?) AS clicks_7d,
         COUNT(*) FILTER (WHERE clicked_at >= ?) AS clicks_30d,
         COUNT(DISTINCT ip_hash) AS unique_visitors,
         MAX(clicked_at) AS last_clicked_at
       FROM clicks
       WHERE url_id = ?`,
      [startOfWindow(7), startOfWindow(30), id],
    );

    res.json({
      success: true,
      message: "URL fetched successfully",
      data: {
        ...formatLink(link, baseUrl),
        clicks_7d: Number(totals.clicks_7d),
        clicks_30d: Number(totals.clicks_30d),
        unique_visitors: Number(totals.unique_visitors),
        last_clicked_at: totals.last_clicked_at,
      },
    });
  } catch (err) {
    return serverError(res, err);
  }
};

// Edit destination, title, expiry, active flag
const updateUrl = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    return res.status(400).json({ success: false, message: "Invalid URL id" });
  }

  const body = req.body || {};
  const has = (key) => Object.prototype.hasOwnProperty.call(body, key);

  const fields = [];
  const values = [];

  if (has("original_url")) {
    const result = validateDestination(body.original_url);
    if (result.error) {
      return res.status(400).json({ success: false, message: result.error });
    }
    fields.push("original_url = ?");
    values.push(result.url);
  }

  if (has("title")) {
    const result = validateTitle(body.title);
    if (result.error) {
      return res.status(400).json({ success: false, message: result.error });
    }
    fields.push("title = ?");
    values.push(result.title);
  }

  if (has("expires_at")) {
    const result = validateExpiry(body.expires_at);
    if (result.error) {
      return res.status(400).json({ success: false, message: result.error });
    }
    fields.push("expires_at = ?");
    values.push(result.expiresAt);
  }

  if (has("is_active")) {
    if (typeof body.is_active !== "boolean") {
      return res
        .status(400)
        .json({ success: false, message: "is_active must be true or false" });
    }
    fields.push("is_active = ?");
    values.push(body.is_active ? 1 : 0);
  }

  if (fields.length === 0) {
    return res.status(400).json({
      success: false,
      message: "Nothing to update. Provide original_url, title, expires_at or is_active",
    });
  }

  const { baseUrl, error: baseUrlError } = getBaseUrl();
  if (baseUrlError) return configError(res, baseUrlError);

  try {
    const [result] = await db.query(
      `UPDATE urls SET ${fields.join(", ")} WHERE id = ?`,
      [...values, id],
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: "URL not found" });
    }

    const link = await findLinkById(id);

    res.json({
      success: true,
      message: "URL updated successfully",
      data: formatLink(link, baseUrl),
    });
  } catch (err) {
    return serverError(res, err);
  }
};

// Analytics for one URL
const getUrlAnalytics = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    return res.status(400).json({ success: false, message: "Invalid URL id" });
  }

  const range = req.query.range === undefined ? "7d" : String(req.query.range);

  if (!Object.prototype.hasOwnProperty.call(RANGES, range)) {
    return res.status(400).json({
      success: false,
      message: "range must be one of 7d, 30d or all",
    });
  }

  try {
    const link = await findLinkById(id);

    if (!link) {
      return res.status(404).json({ success: false, message: "URL not found" });
    }

    const days = RANGES[range];
    const since = days ? startOfWindow(days) : null;
    const sinceClause = since ? "AND clicked_at >= ?" : "";
    const params = since ? [id, since] : [id];

    // Column names below are fixed literals, never user input
    const breakdown = async (column, limit) => {
      const [rows] = await db.query(
        `SELECT ${column} AS name, COUNT(*) AS clicks
         FROM clicks
         WHERE url_id = ? ${sinceClause}
         GROUP BY name
         ORDER BY clicks DESC, name ASC
         LIMIT ${limit}`,
        params,
      );

      return rows.map((row) => ({ name: row.name, clicks: Number(row.clicks) }));
    };

    const [
      [[totals]],
      [dailyRows],
      topReferrers,
      topCountries,
      devices,
      browsers,
      operatingSystems,
    ] = await Promise.all([
      db.query(
        `SELECT COUNT(*) AS clicks, COUNT(DISTINCT ip_hash) AS unique_visitors,
                MIN(clicked_at) AS first_click
         FROM clicks WHERE url_id = ? ${sinceClause}`,
        params,
      ),
      db.query(
        `SELECT to_char(clicked_at AT TIME ZONE '${TIME_ZONE}', 'YYYY-MM-DD') AS date, COUNT(*) AS clicks
         FROM clicks WHERE url_id = ? ${sinceClause}
         GROUP BY date`,
        params,
      ),
      breakdown("COALESCE(referrer, 'Direct')", 10),
      breakdown("COALESCE(country, 'Unknown')", 10),
      breakdown("device_type", 5),
      breakdown("browser", 8),
      breakdown("os", 8),
    ]);

    // Zero-filled day series. "all" starts at the first click (capped).
    let start = since;
    if (!start) {
      const earliest = totals.first_click
        ? new Date(totals.first_click)
        : startOfWindow(7);
      const cap = startOfWindow(MAX_ALL_RANGE_DAYS);
      start = earliest < cap ? cap : earliest;
    }

    res.json({
      success: true,
      message: "Analytics fetched successfully",
      data: {
        range,
        totals: {
          clicks: Number(totals.clicks),
          unique_visitors: Number(totals.unique_visitors),
        },
        clicks_by_day: fillDays(dailyRows, dayRange(start)),
        top_referrers: topReferrers,
        top_countries: topCountries,
        devices,
        browsers,
        operating_systems: operatingSystems,
      },
    });
  } catch (err) {
    return serverError(res, err);
  }
};

// Most recent clicks for one URL, paginated. Only the latest 50 are exposed.
const getUrlClicks = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    return res.status(400).json({ success: false, message: "Invalid URL id" });
  }

  const page = req.query.page === undefined ? 1 : Number(req.query.page);
  const pageSize =
    req.query.limit === undefined ? 10 : Number(req.query.limit);

  if (!Number.isInteger(page) || page < 1) {
    return res
      .status(400)
      .json({ success: false, message: "page must be a positive integer" });
  }

  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > MAX_RECENT_CLICKS) {
    return res.status(400).json({
      success: false,
      message: `limit must be between 1 and ${MAX_RECENT_CLICKS}`,
    });
  }

  try {
    const link = await findLinkById(id);

    if (!link) {
      return res.status(404).json({ success: false, message: "URL not found" });
    }

    const [[counted]] = await db.query(
      "SELECT COUNT(*) AS total FROM clicks WHERE url_id = ?",
      [id],
    );

    const total = Math.min(Number(counted.total), MAX_RECENT_CLICKS);
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const offset = (page - 1) * pageSize;

    // Never read past the 50 most recent clicks
    const rowLimit = Math.max(0, Math.min(pageSize, total - offset));

    let rows = [];
    if (rowLimit > 0) {
      [rows] = await db.query(
        `SELECT id, clicked_at, country, city, device_type, device_vendor,
                device_model, browser, os, referrer, language
         FROM clicks
         WHERE url_id = ?
         ORDER BY clicked_at DESC, id DESC
         LIMIT ? OFFSET ?`,
        [id, rowLimit, offset],
      );
    }

    res.json({
      success: true,
      message: "Clicks fetched successfully",
      data: {
        clicks: rows,
        page,
        page_size: pageSize,
        total,
        total_pages: totalPages,
      },
    });
  } catch (err) {
    return serverError(res, err);
  }
};

// Delete URL (clicks are removed by the foreign key cascade)
const deleteUrl = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    return res.status(400).json({ success: false, message: "Invalid URL id" });
  }

  try {
    const [result] = await db.query("DELETE FROM urls WHERE id = ?", [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: "URL not found" });
    }

    res.json({
      success: true,
      message: "URL deleted successfully",
    });
  } catch (err) {
    return serverError(res, err);
  }
};

module.exports = {
  shortenUrl,
  redirectUrl,
  getAllUrls,
  getUrlById,
  updateUrl,
  getUrlAnalytics,
  getUrlClicks,
  deleteUrl,
};
