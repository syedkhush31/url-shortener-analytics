-- Sample data: 10 links and about 420 clicks spread over the last 30 days.
--
-- WARNING: this DELETES all existing links and clicks first. Use on a
-- development database only.
--
-- Usage:  psql -U <user> -d url_shortener_db -f database/seed.sql
--
-- Click data is generated deterministically (hash based), so every run gives
-- the same shape of data, with dates relative to "now".

-- Same text in, same number (0 to size - 1) out
CREATE OR REPLACE FUNCTION pg_temp.pick(seed text, size int) RETURNS int LANGUAGE sql AS
  $$ SELECT (('x' || substr(md5(seed), 1, 8))::bit(32)::bigint % size)::int $$;

DELETE FROM clicks;
DELETE FROM urls;

INSERT INTO urls
  (id, original_url, short_code, custom_alias, title, expires_at, is_active, created_at)
VALUES
  (1,  'https://www.shopify.com/blog/summer-sale-ideas?utm_source=newsletter', 'summer-sale', 'summer-sale', 'Summer Sale Campaign', NULL, 1, NOW() - INTERVAL '34 days'),
  (2,  'https://www.producthunt.com/posts/tinyroute', 'Ph8xLq', NULL, 'Product Hunt Launch', NULL, 1, NOW() - INTERVAL '28 days'),
  (3,  'https://syedkhush.dev/portfolio', 'portfolio', 'portfolio', 'Portfolio', NULL, 1, NOW() - INTERVAL '44 days'),
  (4,  'https://docs.google.com/presentation/d/1AbCdEfGhIjKlMnOpQrStUvWxYz/edit', 'Qd3Rv9', NULL, 'Q3 Investor Deck', NULL, 1, NOW() - INTERVAL '21 days'),
  (5,  'https://speakerdeck.com/syedkhush/building-fast-url-shorteners', 'react-talk', 'react-talk', 'Conference Talk Slides', NULL, 1, NOW() - INTERVAL '17 days'),
  (6,  'https://newsletter.example.com/issues/42', 'Nw42aB', NULL, 'Weekly Newsletter #42', NULL, 1, NOW() - INTERVAL '12 days'),
  (7,  'https://www.youtube.com/watch?v=jNQXAC9IJVE', 'Yt7mZc', NULL, 'YouTube Tutorial', NULL, 1, NOW() - INTERVAL '9 days'),
  (8,  'https://www.amazon.com/deals', 'bf-deals', 'bf-deals', 'Black Friday Promo', NOW() - INTERVAL '5 days', 1, NOW() - INTERVAL '26 days'),
  (9,  'https://forms.gle/Xk29dLmPqRs7TnVa8', 'Bt9sLk', NULL, 'Old Beta Signup', NULL, 0, NOW() - INTERVAL '40 days'),
  (10, 'https://developer.mozilla.org/en-US/docs/Web/JavaScript', 'Mdn1jS', NULL, 'JavaScript Docs', NOW() + INTERVAL '60 days', 1, NOW() - INTERVAL '6 days');

-- Generate click rows
INSERT INTO clicks
  (url_id, clicked_at, referrer, user_agent, device_type, device_vendor,
   device_model, browser, os, country, city, language, ip_hash)
WITH RECURSIVE seq (n) AS (
  SELECT 1
  UNION ALL
  SELECT n + 1 FROM seq WHERE n < 420
),
rnd AS (
  SELECT
    n,
    pg_temp.pick('link' || n, 100) AS r_link,
    pg_temp.pick('ref' || n, 100) AS r_ref,
    pg_temp.pick('dev' || n, 100) AS r_dev,
    pg_temp.pick('os' || n, 100) AS r_os,
    pg_temp.pick('br' || n, 100) AS r_br,
    pg_temp.pick('time' || n, 10000) / 10000.0 AS r_time,
    pg_temp.pick('ip' || n, 220) AS visitor,
    pg_temp.pick('lang' || n, 100) AS r_lang,
    -- Location is derived from the visitor, so one visitor stays in one place
    pg_temp.pick('geo' || pg_temp.pick('ip' || n, 220), 100) AS r_geo,
    pg_temp.pick('city' || pg_temp.pick('ip' || n, 220), 3) AS r_city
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
      WHEN r_dev < 58 THEN (ARRAY['Windows', 'Windows', 'Windows', 'Windows', 'Windows', 'macOS', 'macOS', 'macOS', 'Linux', 'Chrome OS'])[1 + r_os % 10]
      WHEN r_dev < 92 THEN CASE WHEN r_os < 55 THEN 'Android' ELSE 'iOS' END
      ELSE CASE WHEN r_os < 70 THEN 'iOS' ELSE 'Android' END
    END AS os
  FROM rnd
)
SELECT
  p.url_id,
  -- Skew towards recent days, and never earlier than the link's creation
  NOW() - INTERVAL '1 minute' * LEAST(
    FLOOR(POWER(p.r_time, 1.6) * 30 * 1440),
    FLOOR(EXTRACT(EPOCH FROM NOW() - u.created_at) / 60) - 1
  ) AS clicked_at,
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
      WHEN p.os = 'iOS' THEN CASE WHEN p.r_br < 80 THEN 'Mobile Safari' ELSE 'Chrome' END
      WHEN p.os = 'macOS' THEN (ARRAY['Safari', 'Chrome', 'Chrome', 'Firefox'])[1 + p.r_br % 4]
      WHEN p.os = 'Android' THEN CASE WHEN p.r_br < 85 THEN 'Chrome' ELSE CASE WHEN p.r_br < 95 THEN 'Samsung Internet' ELSE 'Firefox' END END
      ELSE (ARRAY['Chrome', 'Chrome', 'Chrome', 'Chrome', 'Chrome', 'Edge', 'Edge', 'Firefox', 'Firefox', 'Opera'])[1 + p.r_br % 10]
    END) AS user_agent,
  p.device_type,
  CASE
    WHEN p.os = 'iOS' THEN 'Apple'
    WHEN p.os = 'macOS' THEN 'Apple'
    WHEN p.os = 'Android' AND p.device_type = 'tablet' THEN 'Samsung'
    WHEN p.os = 'Android' THEN (ARRAY['Samsung', 'Samsung', 'Google', 'Xiaomi'])[1 + p.r_os % 4]
    ELSE NULL
  END AS device_vendor,
  CASE
    WHEN p.os = 'iOS' AND p.device_type = 'tablet' THEN 'iPad'
    WHEN p.os = 'iOS' THEN 'iPhone'
    WHEN p.os = 'macOS' THEN 'Macintosh'
    WHEN p.os = 'Android' AND p.device_type = 'tablet' THEN 'SM-X710'
    WHEN p.os = 'Android' THEN (ARRAY['SM-S918B', 'SM-A546E', 'Pixel 8', '23049PCD8G'])[1 + p.r_os % 4]
    ELSE NULL
  END AS device_model,
  CASE
    WHEN p.os = 'iOS' THEN CASE WHEN p.r_br < 80 THEN 'Mobile Safari' ELSE 'Chrome' END
    WHEN p.os = 'macOS' THEN (ARRAY['Safari', 'Chrome', 'Chrome', 'Firefox'])[1 + p.r_br % 4]
    WHEN p.os = 'Android' THEN CASE WHEN p.r_br < 85 THEN 'Chrome' ELSE CASE WHEN p.r_br < 95 THEN 'Samsung Internet' ELSE 'Firefox' END END
    ELSE (ARRAY['Chrome', 'Chrome', 'Chrome', 'Chrome', 'Chrome', 'Edge', 'Edge', 'Firefox', 'Firefox', 'Opera'])[1 + p.r_br % 10]
  END AS browser,
  p.os,
  p.country,
  CASE p.country
    WHEN 'SA' THEN (ARRAY['Riyadh', 'Jeddah', 'Dammam'])[1 + p.r_city]
    WHEN 'AE' THEN (ARRAY['Dubai', 'Abu Dhabi', 'Sharjah'])[1 + p.r_city]
    WHEN 'IN' THEN (ARRAY['Mumbai', 'Bengaluru', 'New Delhi'])[1 + p.r_city]
    WHEN 'US' THEN (ARRAY['New York', 'San Francisco', 'Austin'])[1 + p.r_city]
    WHEN 'GB' THEN (ARRAY['London', 'Manchester', 'Birmingham'])[1 + p.r_city]
    ELSE (ARRAY['Cairo', 'Alexandria', 'Giza'])[1 + p.r_city]
  END AS city,
  CASE p.country
    WHEN 'SA' THEN 'ar-SA'
    WHEN 'AE' THEN CASE WHEN p.r_lang < 50 THEN 'ar-AE' ELSE 'en-US' END
    WHEN 'IN' THEN CASE WHEN p.r_lang < 70 THEN 'en-IN' ELSE 'hi-IN' END
    WHEN 'US' THEN 'en-US'
    WHEN 'GB' THEN 'en-GB'
    ELSE 'ar-EG'
  END AS language,
  encode(sha256(('seed-visitor-' || p.visitor)::bytea), 'hex') AS ip_hash
FROM picked p
JOIN urls u ON u.id = p.url_id;

-- Keep the running totals in sync with the click rows
UPDATE urls u
SET clicks = (SELECT COUNT(*) FROM clicks c WHERE c.url_id = u.id);

-- New links continue after the sample ids
SELECT setval(pg_get_serial_sequence('urls', 'id'), 10);
