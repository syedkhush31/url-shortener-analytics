-- Migration 001: click analytics + link management
--
-- Upgrades a database created from the ORIGINAL schema (only `urls`).
-- Safe to run more than once: each step checks whether it is already applied.
-- Existing urls.clicks totals are kept; clicks recorded before this migration
-- have no detail rows, so charts only show activity from now on.
--
-- Usage:  mysql -u <user> -p url_shortener_db < database/migration_001_analytics.sql

USE url_shortener_db;

DROP PROCEDURE IF EXISTS migration_001_analytics;

DELIMITER $$

CREATE PROCEDURE migration_001_analytics()
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'urls' AND COLUMN_NAME = 'title'
  ) THEN
    ALTER TABLE `urls` ADD COLUMN `title` varchar(255) DEFAULT NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'urls' AND COLUMN_NAME = 'expires_at'
  ) THEN
    ALTER TABLE `urls` ADD COLUMN `expires_at` datetime DEFAULT NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'urls' AND COLUMN_NAME = 'is_active'
  ) THEN
    ALTER TABLE `urls` ADD COLUMN `is_active` tinyint(1) NOT NULL DEFAULT '1';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'urls' AND COLUMN_NAME = 'updated_at'
  ) THEN
    ALTER TABLE `urls`
      ADD COLUMN `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;
    UPDATE `urls` SET `updated_at` = `created_at`;
  END IF;
END$$

DELIMITER ;

CALL migration_001_analytics();
DROP PROCEDURE migration_001_analytics;

-- Running total must never be NULL
UPDATE `urls` SET `clicks` = 0 WHERE `clicks` IS NULL;
ALTER TABLE `urls` MODIFY `clicks` int NOT NULL DEFAULT '0';

CREATE TABLE IF NOT EXISTS `clicks` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `url_id` int NOT NULL,
  `clicked_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `referrer` varchar(255) DEFAULT NULL,
  `user_agent` varchar(512) DEFAULT NULL,
  `device_type` enum('desktop','mobile','tablet') NOT NULL DEFAULT 'desktop',
  `browser` varchar(50) DEFAULT NULL,
  `os` varchar(50) DEFAULT NULL,
  `ip_hash` char(64) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_clicks_url_time` (`url_id`, `clicked_at`),
  KEY `idx_clicks_time` (`clicked_at`),
  CONSTRAINT `fk_clicks_url` FOREIGN KEY (`url_id`)
    REFERENCES `urls` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
