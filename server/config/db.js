require("dotenv").config();
const { createPool } = require("./postgres");

const pool = createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 5432,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ssl: process.env.DB_SSL === "true", // hosted databases (Neon) need an encrypted connection
  max: 10,
});

// Verify the database is reachable on startup
pool
  .query("SELECT 1")
  .then(() => console.log("✅ Connected to PostgreSQL Database!"))
  .catch((err) => console.error("❌ Database connection failed:", err.message));

module.exports = pool;
