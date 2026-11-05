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
  (`url_id`, `clicked_at`, `referrer`, `user_agent`, `device_type`, `browser`, `os`, `ip_hash`)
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
    CRC32(CONCAT('ip', n)) MOD 220 AS visitor
  FROM seq
),
picked AS (
  SELECT
    n, r_ref, r_br, r_time, visitor,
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
    WHEN p.os = 'iOS' THEN IF(p.r_br < 80, 'Mobile Safari', 'Chrome')
    WHEN p.os = 'macOS' THEN ELT(1 + (p.r_br MOD 4), 'Safari', 'Chrome', 'Chrome', 'Firefox')
    WHEN p.os = 'Android' THEN IF(p.r_br < 85, 'Chrome', IF(p.r_br < 95, 'Samsung Internet', 'Firefox'))
    ELSE ELT(1 + (p.r_br MOD 10), 'Chrome', 'Chrome', 'Chrome', 'Chrome', 'Chrome', 'Edge', 'Edge', 'Firefox', 'Firefox', 'Opera')
  END AS browser,
  p.os,
  SHA2(CONCAT('seed-visitor-', p.visitor), 256) AS ip_hash
FROM picked p
JOIN `urls` u ON u.id = p.url_id;

-- Keep the running totals in sync with the click rows
UPDATE `urls` u
SET u.`clicks` = (SELECT COUNT(*) FROM `clicks` c WHERE c.`url_id` = u.`id`);
