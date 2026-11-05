-- Migration 002: richer click details
--
-- Adds to `clicks`: device_vendor, device_model, country, city, language.
-- Requires migration_001_analytics.sql to have been applied first.
-- Safe to run more than once: each column is only added if it is missing.
-- Existing click rows keep NULL in the new columns (shown as "Unknown").
--
-- Usage:  mysql -u <user> -p url_shortener_db < database/migration_002_click_details.sql

USE url_shortener_db;

DROP PROCEDURE IF EXISTS migration_002_click_details;

DELIMITER $$

CREATE PROCEDURE migration_002_click_details()
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'clicks' AND COLUMN_NAME = 'device_vendor'
  ) THEN
    ALTER TABLE `clicks` ADD COLUMN `device_vendor` varchar(50) DEFAULT NULL AFTER `device_type`;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'clicks' AND COLUMN_NAME = 'device_model'
  ) THEN
    ALTER TABLE `clicks` ADD COLUMN `device_model` varchar(100) DEFAULT NULL AFTER `device_vendor`;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'clicks' AND COLUMN_NAME = 'country'
  ) THEN
    ALTER TABLE `clicks` ADD COLUMN `country` char(2) DEFAULT NULL AFTER `os`;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'clicks' AND COLUMN_NAME = 'city'
  ) THEN
    ALTER TABLE `clicks` ADD COLUMN `city` varchar(100) DEFAULT NULL AFTER `country`;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'clicks' AND COLUMN_NAME = 'language'
  ) THEN
    ALTER TABLE `clicks` ADD COLUMN `language` varchar(20) DEFAULT NULL AFTER `city`;
  END IF;
END$$

DELIMITER ;

CALL migration_002_click_details();
DROP PROCEDURE migration_002_click_details;
