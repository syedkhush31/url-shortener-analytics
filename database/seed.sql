-- Sample data: 10 links and about 420 clicks spread over the last 30 days.
--
-- WARNING: this DELETES all existing links and clicks first. Use on a
-- development database only.
--
-- Usage:  mysql -u <user> -p url_shortener_db < database/seed.sql
--
-- Click data is generated deterministically (CRC32 based), so every run gives
-- the same shape of data, with dates relative to "now".

USE url_shortener_db;

DELETE FROM `clicks`;
DELETE FROM `urls`;
ALTER TABLE `urls` AUTO_INCREMENT = 1;

INSERT INTO `urls`
  (`id`, `original_url`, `short_code`, `custom_alias`, `title`, `expires_at`, `is_active`, `created_at`)
VALUES
  (1,  'https://www.shopify.com/blog/summer-sale-ideas?utm_source=newsletter', 'summer-sale', 'summer-sale', 'Summer Sale Campaign', NULL, 1, NOW() - INTERVAL 34 DAY),
  (2,  'https://www.producthunt.com/posts/tinyroute', 'Ph8xLq', NULL, 'Product Hunt Launch', NULL, 1, NOW() - INTERVAL 28 DAY),
  (3,  'https://syedkhush.dev/portfolio', 'portfolio', 'portfolio', 'Portfolio', NULL, 1, NOW() - INTERVAL 44 DAY),
  (4,  'https://docs.google.com/presentation/d/1AbCdEfGhIjKlMnOpQrStUvWxYz/edit', 'Qd3Rv9', NULL, 'Q3 Investor Deck', NULL, 1, NOW() - INTERVAL 21 DAY),
  (5,  'https://speakerdeck.com/syedkhush/building-fast-url-shorteners', 'react-talk', 'react-talk', 'Conference Talk Slides', NULL, 1, NOW() - INTERVAL 17 DAY),
  (6,  'https://newsletter.example.com/issues/42', 'Nw42aB', NULL, 'Weekly Newsletter #42', NULL, 1, NOW() - INTERVAL 12 DAY),
  (7,  'https://www.youtube.com/watch?v=jNQXAC9IJVE', 'Yt7mZc', NULL, 'YouTube Tutorial', NULL, 1, NOW() - INTERVAL 9 DAY),
  (8,  'https://www.amazon.com/deals', 'bf-deals', 'bf-deals', 'Black Friday Promo', NOW() - INTERVAL 5 DAY, 1, NOW() - INTERVAL 26 DAY),
  (9,  'https://forms.gle/Xk29dLmPqRs7TnVa8', 'Bt9sLk', NULL, 'Old Beta Signup', NULL, 0, NOW() - INTERVAL 40 DAY),
  (10, 'https://developer.mozilla.org/en-US/docs/Web/JavaScript', 'Mdn1jS', NULL, 'JavaScript Docs', NOW() + INTERVAL 60 DAY, 1, NOW() - INTERVAL 6 DAY);

-- Generate click rows
INSERT INTO `clicks`
  (`url_id`, `clicked_at`, `referrer`, `user_agent`, `device_type`, `device_vendor`,
   `device_model`, `browser`, `os`, `country`, `city`, `language`, `ip_hash`)
WITH RECURSIVE seq (n) AS (
  SELECT 1
  UNION ALL
  SELECT n + 1 FROM seq WHERE n < 420
),
rnd AS (
  SELECT
    n,
    CRC32(CONCAT('link', n)) MOD 100 AS r_link,
    CRC32(CONCAT('ref', n)) MOD 100 AS r_ref,
    CRC32(CONCAT('dev', n)) MOD 100 AS r_dev,
    CRC32(CONCAT('os', n)) MOD 100 AS r_os,
    CRC32(CONCAT('br', n)) MOD 100 AS r_br,
    (CRC32(CONCAT('time', n)) MOD 10000) / 10000 AS r_time,
    CRC32(CONCAT('ip', n)) MOD 220 AS visitor,
    CRC32(CONCAT('lang', n)) MOD 100 AS r_lang,
    -- Location is derived from the visitor, so one visitor stays in one place
    CRC32(CONCAT('geo', CRC32(CONCAT('ip', n)) MOD 220)) MOD 100 AS r_geo,
    CRC32(CONCAT('city', CRC32(CONCAT('ip', n)) MOD 220)) MOD 3 AS r_city
  FROM seq
),
picked AS (
  SELECT
    n, r_ref, r_br, r_os, r_lang, r_city, r_time, visitor,
    CASE
      WHEN r_geo < 24 THEN 'SA'
      WHEN r_geo < 40 THEN 'AE'
      WHEN r_geo < 60 THEN 'IN'
      WHEN r_geo < 78 THEN 'US'
      WHEN r_geo < 90 THEN 'GB'
      ELSE 'EG'
    END AS country,
    CASE
      WHEN r_link < 22 THEN 1
      WHEN r_link < 39 THEN 2
      WHEN r_link < 53 THEN 3
      WHEN r_link < 65 THEN 4
      WHEN r_link < 75 THEN 5
      WHEN r_link < 83 THEN 6
      WHEN r_link < 89 THEN 7
      WHEN r_link < 94 THEN 8
      WHEN r_link < 98 THEN 9
      ELSE 10
    END AS url_id,
    CASE WHEN r_dev < 58 THEN 'desktop' WHEN r_dev < 92 THEN 'mobile' ELSE 'tablet' END AS device_type,
    CASE
      WHEN r_dev < 58 THEN ELT(1 + (r_os MOD 10), 'Windows', 'Windows', 'Windows', 'Windows', 'Windows', 'macOS', 'macOS', 'macOS', 'Linux', 'Chrome OS')
      WHEN r_dev < 92 THEN IF(r_os < 55, 'Android', 'iOS')
      ELSE IF(r_os < 70, 'iOS', 'Android')
    END AS os
  FROM rnd
)
SELECT
  p.url_id,
  -- Skew towards recent days, and never earlier than the link's creation
  NOW() - INTERVAL LEAST(
    FLOOR(POW(p.r_time, 1.6) * 30 * 1440),
    TIMESTAMPDIFF(MINUTE, u.created_at, NOW()) - 1
  ) MINUTE AS clicked_at,
  CASE
    WHEN p.r_ref < 30 THEN NULL
    WHEN p.r_ref < 48 THEN 'google.com'
    WHEN p.r_ref < 62 THEN 't.co'
    WHEN p.r_ref < 74 THEN 'facebook.com'
    WHEN p.r_ref < 82 THEN 'linkedin.com'
    WHEN p.r_ref < 88 THEN 'instagram.com'
    WHEN p.r_ref < 93 THEN 'reddit.com'
    WHEN p.r_ref < 97 THEN 'news.ycombinator.com'
    ELSE 'youtube.com'
  END AS referrer,
  CONCAT('Mozilla/5.0 (', p.os, '; ', p.device_type, ') ',
    CASE
      WHEN p.os = 'iOS' THEN IF(p.r_br < 80, 'Mobile Safari', 'Chrome')
      WHEN p.os = 'macOS' THEN ELT(1 + (p.r_br MOD 4), 'Safari', 'Chrome', 'Chrome', 'Firefox')
      WHEN p.os = 'Android' THEN IF(p.r_br < 85, 'Chrome', IF(p.r_br < 95, 'Samsung Internet', 'Firefox'))
      ELSE ELT(1 + (p.r_br MOD 10), 'Chrome', 'Chrome', 'Chrome', 'Chrome', 'Chrome', 'Edge', 'Edge', 'Firefox', 'Firefox', 'Opera')
    END) AS user_agent,
  p.device_type,
  CASE
    WHEN p.os = 'iOS' THEN 'Apple'
    WHEN p.os = 'macOS' THEN 'Apple'
    WHEN p.os = 'Android' AND p.device_type = 'tablet' THEN 'Samsung'
    WHEN p.os = 'Android' THEN ELT(1 + (p.r_os MOD 4), 'Samsung', 'Samsung', 'Google', 'Xiaomi')
    ELSE NULL
  END AS device_vendor,
  CASE
    WHEN p.os = 'iOS' AND p.device_type = 'tablet' THEN 'iPad'
    WHEN p.os = 'iOS' THEN 'iPhone'
    WHEN p.os = 'macOS' THEN 'Macintosh'
    WHEN p.os = 'Android' AND p.device_type = 'tablet' THEN 'SM-X710'
    WHEN p.os = 'Android' THEN ELT(1 + (p.r_os MOD 4), 'SM-S918B', 'SM-A546E', 'Pixel 8', '23049PCD8G')
    ELSE NULL
  END AS device_model,
  CASE
    WHEN p.os = 'iOS' THEN IF(p.r_br < 80, 'Mobile Safari', 'Chrome')
    WHEN p.os = 'macOS' THEN ELT(1 + (p.r_br MOD 4), 'Safari', 'Chrome', 'Chrome', 'Firefox')
    WHEN p.os = 'Android' THEN IF(p.r_br < 85, 'Chrome', IF(p.r_br < 95, 'Samsung Internet', 'Firefox'))
    ELSE ELT(1 + (p.r_br MOD 10), 'Chrome', 'Chrome', 'Chrome', 'Chrome', 'Chrome', 'Edge', 'Edge', 'Firefox', 'Firefox', 'Opera')
  END AS browser,
  p.os,
  p.country,
  CASE p.country
    WHEN 'SA' THEN ELT(1 + p.r_city, 'Riyadh', 'Jeddah', 'Dammam')
    WHEN 'AE' THEN ELT(1 + p.r_city, 'Dubai', 'Abu Dhabi', 'Sharjah')
    WHEN 'IN' THEN ELT(1 + p.r_city, 'Mumbai', 'Bengaluru', 'New Delhi')
    WHEN 'US' THEN ELT(1 + p.r_city, 'New York', 'San Francisco', 'Austin')
    WHEN 'GB' THEN ELT(1 + p.r_city, 'London', 'Manchester', 'Birmingham')
    ELSE ELT(1 + p.r_city, 'Cairo', 'Alexandria', 'Giza')
  END AS city,
  CASE p.country
    WHEN 'SA' THEN 'ar-SA'
    WHEN 'AE' THEN IF(p.r_lang < 50, 'ar-AE', 'en-US')
    WHEN 'IN' THEN IF(p.r_lang < 70, 'en-IN', 'hi-IN')
    WHEN 'US' THEN 'en-US'
    WHEN 'GB' THEN 'en-GB'
    ELSE 'ar-EG'
  END AS language,
  SHA2(CONCAT('seed-visitor-', p.visitor), 256) AS ip_hash
FROM picked p
JOIN `urls` u ON u.id = p.url_id;

-- Keep the running totals in sync with the click rows
UPDATE `urls` u
SET u.`clicks` = (SELECT COUNT(*) FROM `clicks` c WHERE c.`url_id` = u.`id`);
