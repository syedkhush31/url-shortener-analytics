# Tinyroute (URL Shortener with Analytics)

**Project:** Tinyroute  
**Version:** 2.0.0  
**Author:** Syed Khush  
**Status:** In Development  
**Document:** Database Design  
**Last Updated:** November 2026

---

# 1. Introduction

This document describes the database design for Tinyroute.

The application uses PostgreSQL. The database stores shortened links and one record for every redirect, which powers the analytics pages.

The structure is small and normalized, and is created by `database/schema.sql`.

---

# 2. Database Overview

**Database Name**

```
url_shortener_db
```

**Database Management System**

```
PostgreSQL
```

**Character Set**

```
utf8mb4
```

**Collation**

```
utf8mb4_0900_ai_ci
```

**Storage Engine**

```
InnoDB
```

---

# 3. Database Objectives

The database should:

- Store original URLs, short codes and custom aliases.
- Store optional link settings: title, expiry date and an active flag.
- Store one record for every redirect.
- Keep a running click total on each link for fast listing.
- Keep a relationship between links and clicks, and remove clicks when a link is deleted.
- Never store raw visitor IP addresses.
- Support fast analytics queries by link and by date.

---

# 4. Entity Relationship Diagram (ER Diagram)

```
+-----------------------------+
|            urls             |
+-----------------------------+
| id (PK)                     |
| original_url                |
| short_code (UNIQUE)         |
| custom_alias (UNIQUE)       |
| title                       |
| clicks                      |
| expires_at                  |
| is_active                   |
| created_at                  |
| updated_at                  |
+--------------+--------------+
               |
               | 1
               |
               |-------------------------<
                                         N
                          +-----------------------------+
                          |           clicks            |
                          +-----------------------------+
                          | id (PK)                     |
                          | url_id (FK -> urls.id)      |
                          | clicked_at                  |
                          | referrer                    |
                          | user_agent                  |
                          | device_type                 |
                          | device_vendor               |
                          | device_model                |
                          | browser                     |
                          | os                          |
                          | country                     |
                          | city                        |
                          | language                    |
                          | ip_hash                     |
                          +-----------------------------+
```

---

# 5. Table Design

## 5.1 urls Table

### Purpose

Stores every shortened link and its settings.

### Columns

| Column       | Data Type     | Constraints                                   | Description                                              |
| ------------ | ------------- | --------------------------------------------- | -------------------------------------------------------- |
| id           | INT           | PRIMARY KEY, AUTO_INCREMENT                   | Unique identifier                                        |
| original_url | VARCHAR(2048) | NOT NULL                                      | Destination URL                                          |
| short_code   | VARCHAR(50)   | NOT NULL, UNIQUE                              | Path of the short URL. Equals the alias when one is used |
| custom_alias | VARCHAR(50)   | NULL, UNIQUE                                  | Custom alias chosen by the user                          |
| title        | VARCHAR(255)  | NULL                                          | Optional label                                           |
| clicks       | INT           | NOT NULL, DEFAULT 0                           | Running total of redirects                               |
| expires_at   | DATETIME      | NULL                                          | Expiry time. `NULL` means the link never expires         |
| is_active    | TINYINT(1)    | NOT NULL, DEFAULT 1                           | `0` when the link has been disabled                      |
| created_at   | TIMESTAMP     | DEFAULT CURRENT_TIMESTAMP                     | Creation time                                            |
| updated_at   | TIMESTAMP     | DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP | Time of the last change                          |

The link status (`active`, `expired`, `disabled`) is not stored. It is calculated from `is_active` and `expires_at` when a link is read.

---

## 5.2 clicks Table

### Purpose

Stores one record every time a short link redirects a visitor.

### Columns

| Column        | Data Type    | Constraints                                    | Description                                                   |
| ------------- | ------------ | ---------------------------------------------- | ------------------------------------------------------------- |
| id            | BIGINT       | PRIMARY KEY, AUTO_INCREMENT                    | Unique click identifier                                       |
| url_id        | INT          | NOT NULL, FOREIGN KEY, ON DELETE CASCADE       | Link that was clicked                                         |
| clicked_at    | DATETIME     | NOT NULL, DEFAULT CURRENT_TIMESTAMP            | Time of the click                                             |
| referrer      | VARCHAR(255) | NULL                                           | Referring hostname. `NULL` means direct traffic               |
| user_agent    | VARCHAR(512) | NULL                                           | Raw `User-Agent` header, truncated                            |
| device_type   | ENUM         | NOT NULL, DEFAULT 'desktop'                    | `desktop`, `mobile` or `tablet`                               |
| device_vendor | VARCHAR(50)  | NULL                                           | For example `Apple`, `Samsung`                                |
| device_model  | VARCHAR(100) | NULL                                           | For example `iPhone`, `SM-S918B`                              |
| browser       | VARCHAR(50)  | NULL                                           | Browser name                                                  |
| os            | VARCHAR(50)  | NULL                                           | Operating system name                                         |
| country       | CHAR(2)      | NULL                                           | ISO 3166-1 alpha-2 code. `NULL` means unknown                 |
| city          | VARCHAR(100) | NULL                                           | City name. `NULL` means unknown                               |
| language      | VARCHAR(20)  | NULL                                           | First `Accept-Language` tag, for example `en-US`              |
| ip_hash       | CHAR(64)     | NULL                                           | Salted SHA-256 hash of the visitor IP                         |

### Privacy

- The raw IP address is **never** stored.
- `ip_hash` is a one-way hash (SHA-256 with the secret `IP_HASH_SALT`). It is only used to count unique visitors.
- Country and city are resolved from the IP at click time with the offline `geoip-lite` database. No external service receives the address. Local and private addresses resolve to nothing and are stored as `NULL`.

---

# 6. Relationship Between Tables

The database has a **one-to-many** relationship.

- One link can receive many clicks.
- Each click belongs to exactly one link.

```
urls (1) ---------< clicks (Many)
```

---

# 7. Keys and Constraints

### urls

- Primary key: `id`
- Unique: `short_code`, `custom_alias`

The unique constraints are the source of truth for preventing duplicates. The application inserts directly and reacts to a duplicate-key error, which is safe when several requests arrive at the same time.

### clicks

- Primary key: `id`
- Foreign key: `url_id` references `urls.id` with `ON DELETE CASCADE`, so deleting a link removes its clicks.

---

# 8. Indexing Strategy

| Table  | Index                       | Columns                | Reason                                           |
| ------ | --------------------------- | ---------------------- | ------------------------------------------------ |
| urls   | PRIMARY                     | id                     | Lookup by id                                     |
| urls   | short_code (unique)         | short_code             | Fast lookup on every redirect                    |
| urls   | custom_alias (unique)       | custom_alias           | Alias lookup and duplicate prevention            |
| clicks | PRIMARY                     | id                     | Row identity                                     |
| clicks | idx_clicks_url_time         | url_id, clicked_at     | Per-link analytics, date ranges and recent clicks |
| clicks | idx_clicks_time             | clicked_at             | Dashboard totals across all links                |

---

# 9. Data Flow

## Creating a Link

```
Request -> validate -> generate short code (or use alias) -> INSERT into urls
```

## Redirecting a Visitor

```
Visitor -> SELECT link by short code or alias
        -> expired or disabled? show a 410 page
        -> send 302 redirect
        -> afterwards: INSERT into clicks, UPDATE urls.clicks = clicks + 1
```

The click is recorded after the redirect has been sent, so a slow or failing insert never delays the visitor.

## Reading Analytics

```
Dashboard -> aggregate queries on urls and clicks
Link page -> GROUP BY day, referrer, country, device_type, browser, os
```

---

# 10. Setup and Migrations

| File                                   | Purpose                                                         |
| -------------------------------------- | --------------------------------------------------------------- |
| database/schema.sql                    | Creates the database and both tables (new installs)             |
| database/migration_001_analytics.sql   | Existing database: adds title, expires_at, is_active, updated_at and creates `clicks` |
| database/migration_002_click_details.sql | Existing database: adds device_vendor, device_model, country, city and language to `clicks` |
| database/seed.sql                      | Optional sample data: 10 links and about 420 clicks. Deletes existing data first |

Run the migrations in order. Each one checks what already exists, so running it twice is safe. Clicks recorded before a migration keep `NULL` in the columns that migration added.

---

# 11. Sample Data

## urls

| id | title                | short_code  | clicks | expires_at          | is_active |
| -- | -------------------- | ----------- | ------ | ------------------- | --------- |
| 1  | Summer Sale Campaign | summer-sale | 90     | NULL                | 1         |
| 8  | Black Friday Promo   | bf-deals    | 19     | (a past date)       | 1         |
| 9  | Old Beta Signup      | Bt9sLk      | 18     | NULL                | 0         |

## clicks

| id | url_id | country | city      | device_type | device_vendor | device_model | browser       | os      |
| -- | ------ | ------- | --------- | ----------- | ------------- | ------------ | ------------- | ------- |
| 1  | 1      | AE      | Dubai     | mobile      | Apple         | iPhone       | Mobile Safari | iOS     |
| 2  | 1      | SA      | Riyadh    | desktop     | NULL          | NULL         | Chrome        | Windows |
| 3  | 3      | IN      | Mumbai    | mobile      | Samsung       | SM-S918B     | Chrome        | Android |

---

# 12. Database Design Decisions

### Separate links and clicks

Click detail lives in its own table, so the link table stays small and fast to list.

### Running total on the link

`urls.clicks` is kept as a total so the dashboard list does not need to count thousands of rows. The detail rows remain the source for charts.

### Status is calculated

`expired` depends on the current time, so it is derived on read instead of stored. This avoids a background job.

### Hashed IPs

Unique visitors can be counted without keeping personal data.

### Cascade delete

Removing a link removes its clicks automatically, so no orphan rows remain.

---

# 13. Summary

The database uses two related tables. `urls` holds the links and their settings. `clicks` holds one anonymized record per redirect. Indexes on `(url_id, clicked_at)` keep per-link analytics fast.

---

# Document Revision History

| Version | Date          | Description                                                            |
| ------- | ------------- | ---------------------------------------------------------------------- |
| 1.0.0   | July 2026     | Initial Database Design Document                                       |
| 2.0.0   | November 2026 | Updated to the implemented schema: link settings, click details, migrations |

---
