CREATE DATABASE IF NOT EXISTS url_shortener_db;

USE url_shortener_db;

CREATE TABLE IF NOT EXISTS `urls` (
  `id` int NOT NULL AUTO_INCREMENT,
  `original_url` varchar(2048) NOT NULL,
  `short_code` varchar(50) NOT NULL,
  `clicks` int NOT NULL DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `custom_alias` varchar(50) DEFAULT NULL,
  `title` varchar(255) DEFAULT NULL,
  `expires_at` datetime DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `short_code` (`short_code`),
  UNIQUE KEY `custom_alias` (`custom_alias`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- One row per redirect. urls.clicks is kept as the running total.
CREATE TABLE IF NOT EXISTS `clicks` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `url_id` int NOT NULL,
  `clicked_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `referrer` varchar(255) DEFAULT NULL,
  `user_agent` varchar(512) DEFAULT NULL,
  `device_type` enum('desktop','mobile','tablet') NOT NULL DEFAULT 'desktop',
  `device_vendor` varchar(50) DEFAULT NULL,
  `device_model` varchar(100) DEFAULT NULL,
  `browser` varchar(50) DEFAULT NULL,
  `os` varchar(50) DEFAULT NULL,
  `country` char(2) DEFAULT NULL,
  `city` varchar(100) DEFAULT NULL,
  `language` varchar(20) DEFAULT NULL,
  `ip_hash` char(64) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_clicks_url_time` (`url_id`, `clicked_at`),
  KEY `idx_clicks_time` (`clicked_at`),
  CONSTRAINT `fk_clicks_url` FOREIGN KEY (`url_id`)
    REFERENCES `urls` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
