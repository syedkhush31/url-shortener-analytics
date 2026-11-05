const db = require("../config/db");
const { startOfToday, startOfWindow, dayRange, fillDays } = require("../utils/dates");

// Dashboard totals plus clicks per day across all links
const getStats = async (req, res) => {
  try {
    const since = startOfWindow(30);

    const [[[totals]], [[topLink]], [[today]], [daily]] = await Promise.all([
      db.query(
        `SELECT
           COUNT(*) AS total_links,
           COALESCE(SUM(is_active = 1 AND (expires_at IS NULL OR expires_at > ?)), 0) AS active_links,
           COALESCE(SUM(clicks), 0) AS total_clicks
         FROM urls`,
        [new Date()],
      ),
      db.query(
        `SELECT id, title, short_code, clicks
         FROM urls
         WHERE clicks > 0
         ORDER BY clicks DESC, id ASC
         LIMIT 1`,
      ),
      db.query(`SELECT COUNT(*) AS clicks FROM clicks WHERE clicked_at >= ?`, [
        startOfToday(),
      ]),
      db.query(
        `SELECT DATE_FORMAT(clicked_at, '%Y-%m-%d') AS date, COUNT(*) AS clicks
         FROM clicks
         WHERE clicked_at >= ?
         GROUP BY date`,
        [since],
      ),
    ]);

    res.json({
      success: true,
      message: "Stats fetched successfully",
      data: {
        total_links: Number(totals.total_links),
        active_links: Number(totals.active_links),
        total_clicks: Number(totals.total_clicks),
        clicks_today: Number(today.clicks),
        top_link: topLink || null,
        clicks_by_day: fillDays(daily, dayRange(since)),
      },
    });
  } catch (err) {
    console.error(err);

    res.status(500).json({
      success: false,
      message: "Database Error",
    });
  }
};

module.exports = { getStats };
