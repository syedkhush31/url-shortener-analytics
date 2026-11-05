# Tinyroute (URL Shortener with Analytics)

**Project:** Tinyroute  
**Version:** 2.0.0  
**Author:** Syed Khush  
**Status:** In Development  
**Document:** API Design  
**Last Updated:** November 2026

---

# 1. Introduction

This document defines the REST API used by the Tinyroute frontend and any other client (for example Postman).

All endpoints return JSON, except the redirect endpoint (`GET /:shortCode`), which performs an HTTP redirect or returns an HTML page.

A ready-to-use Postman collection is available in the `postman/` folder.

---

# 2. Base URL

During development:

```
http://localhost:5000
```

All JSON endpoints are under `/api`.

---

# 3. API Overview

| Method | Endpoint                  | Description                                          |
| ------ | ------------------------- | ---------------------------------------------------- |
| POST   | /api/shorten              | Create a short link (rate limited)                   |
| GET    | /api/urls                 | List all links                                       |
| GET    | /api/urls/:id             | Get one link with its totals                         |
| PATCH  | /api/urls/:id             | Edit destination, title, expiry or active flag       |
| DELETE | /api/urls/:id             | Delete a link and its clicks                         |
| GET    | /api/urls/:id/analytics   | Clicks per day and breakdowns for one link           |
| GET    | /api/urls/:id/clicks      | Latest 50 clicks for one link, paginated             |
| GET    | /api/stats                | Dashboard totals and clicks per day for all links    |
| GET    | /:shortCode               | Redirect to the original URL                         |

---

# 4. Conventions

## 4.1 Response Format

Successful responses:

```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": {}
}
```

Error responses:

```json
{
  "success": false,
  "message": "Error message"
}
```

## 4.2 The Link Object

Most link endpoints return this object (or an array of it).

```json
{
  "id": 3,
  "title": "Portfolio",
  "original_url": "https://syedkhush.dev/portfolio",
  "short_code": "portfolio",
  "custom_alias": "portfolio",
  "short_url": "http://localhost:5000/portfolio",
  "clicks": 63,
  "expires_at": null,
  "is_active": true,
  "status": "active",
  "created_at": "2026-09-22T07:31:27.000Z",
  "updated_at": "2026-11-05T07:31:41.000Z"
}
```

| Field        | Description                                                              |
| ------------ | ------------------------------------------------------------------------ |
| title        | Optional label, or `null`                                                |
| short_code   | The path of the short URL. Equals `custom_alias` when an alias was used  |
| short_url    | Full short URL, built from the server's `BASE_URL`                       |
| clicks       | Running total of redirects                                               |
| expires_at   | Expiry time (ISO 8601) or `null`                                         |
| is_active    | `false` when the link has been disabled                                  |
| status       | `active`, `expired` or `disabled` (disabled takes priority over expired) |

## 4.3 Link IDs

`:id` must be a positive integer. Anything else returns `400` with the message `Invalid URL id`. An unknown id returns `404` with `URL not found`.

---

# 5. Endpoints

---

## 5.1 Create Short Link

### Endpoint

```
POST /api/shorten
```

### Request Body

```json
{
  "original_url": "https://example.com/blog/summer-sale",
  "title": "Summer sale",
  "custom_alias": "summer-sale",
  "expires_at": "2030-12-31T23:59:59.000Z"
}
```

| Field        | Required | Rules                                                                                   |
| ------------ | -------- | --------------------------------------------------------------------------------------- |
| original_url | Yes      | Valid `http://` or `https://` URL, up to 2048 characters                                |
| title        | No       | Up to 255 characters                                                                    |
| custom_alias | No       | 3 to 50 characters: letters, numbers, `-` and `_`. Reserved names are rejected          |
| expires_at   | No       | ISO 8601 date and time in the future                                                    |

### Success Response

**Status Code:** `201 Created`

```json
{
  "success": true,
  "message": "Short URL created successfully",
  "data": {
    "id": 12,
    "title": "Summer sale",
    "original_url": "https://example.com/blog/summer-sale",
    "short_code": "summer-sale",
    "custom_alias": "summer-sale",
    "short_url": "http://localhost:5000/summer-sale",
    "clicks": 0,
    "expires_at": "2030-12-31T23:59:59.000Z",
    "is_active": true,
    "status": "active",
    "created_at": "2026-11-05T07:31:41.000Z",
    "updated_at": "2026-11-05T07:31:41.000Z"
  }
}
```

### Error Responses

| Status | Message                                                              | Cause                                  |
| ------ | -------------------------------------------------------------------- | -------------------------------------- |
| 400    | URL is required                                                      | Missing `original_url`                 |
| 400    | Please enter a valid URL                                             | Not a parsable URL                     |
| 400    | Only http:// and https:// URLs are allowed                           | Other protocol (for example `ftp:`)    |
| 400    | You cannot shorten a link to this service                            | Destination host equals `BASE_URL`     |
| 400    | Links to local or private addresses are not allowed                  | `localhost`, `127.*`, `10.*`, `192.168.*`, `172.16-31.*`, `::1` |
| 400    | URLs containing credentials are not allowed                          | `user:pass@` in the URL                |
| 400    | Custom alias can only contain letters, numbers, hyphens, and underscores | Invalid alias characters           |
| 400    | Custom alias must be between 3 and 50 characters                     | Alias too short or long                |
| 400    | This alias is reserved. Please choose another one                    | `api`, `dashboard`, `links`, `assets`, `favicon.ico`, `robots.txt` |
| 400    | Expiry date must be in the future                                    | `expires_at` is in the past            |
| 409    | This custom alias is already taken                                   | Alias exists                           |
| 429    | Too many links created. Please try again later.                      | Rate limit reached                     |
| 503    | Could not generate a unique short code. Please try again.            | Repeated random code collisions        |

### Rate Limit

By default one IP address can create 20 links every 15 minutes (`RATE_LIMIT_MAX`, `RATE_LIMIT_WINDOW_MIN`). Every request to this endpoint counts, including rejected ones. Responses include the standard `RateLimit` and `RateLimit-Policy` headers.

---

## 5.2 List Links

### Endpoint

```
GET /api/urls
```

### Description

Returns every link, newest first. Each item is a link object plus `sparkline`: an array of seven numbers with the clicks per day for the last seven days, oldest first, ending today.

### Success Response

**Status Code:** `200 OK`

```json
{
  "success": true,
  "message": "URLs fetched successfully",
  "data": [
    {
      "id": 3,
      "title": "Portfolio",
      "original_url": "https://syedkhush.dev/portfolio",
      "short_code": "portfolio",
      "custom_alias": "portfolio",
      "short_url": "http://localhost:5000/portfolio",
      "clicks": 63,
      "expires_at": null,
      "is_active": true,
      "status": "active",
      "created_at": "2026-09-22T07:31:27.000Z",
      "updated_at": "2026-09-22T07:31:27.000Z",
      "sparkline": [1, 0, 2, 4, 3, 6, 5]
    }
  ]
}
```

---

## 5.3 Get One Link

### Endpoint

```
GET /api/urls/:id
```

### Success Response

**Status Code:** `200 OK`

The link object plus:

| Field           | Description                                   |
| --------------- | --------------------------------------------- |
| clicks_7d       | Clicks in the last 7 days (including today)   |
| clicks_30d      | Clicks in the last 30 days                    |
| unique_visitors | Distinct hashed IPs across all recorded clicks |
| last_clicked_at | Time of the latest click, or `null`           |

```json
{
  "success": true,
  "message": "URL fetched successfully",
  "data": {
    "id": 3,
    "title": "Portfolio",
    "original_url": "https://syedkhush.dev/portfolio",
    "short_code": "portfolio",
    "custom_alias": "portfolio",
    "short_url": "http://localhost:5000/portfolio",
    "clicks": 63,
    "expires_at": null,
    "is_active": true,
    "status": "active",
    "created_at": "2026-09-22T07:31:27.000Z",
    "updated_at": "2026-09-22T07:31:27.000Z",
    "clicks_7d": 20,
    "clicks_30d": 63,
    "unique_visitors": 53,
    "last_clicked_at": "2026-11-05T07:31:42.000Z"
  }
}
```

### Error Responses

`400` invalid id, `404` link not found.

---

## 5.4 Update Link

### Endpoint

```
PATCH /api/urls/:id
```

### Description

Updates one or more fields. Fields that are not sent are left unchanged. The short code and alias cannot be changed.

### Request Body

```json
{
  "original_url": "https://example.com/docs/new-destination",
  "title": "Renamed",
  "expires_at": "2031-01-31T12:00:00.000Z",
  "is_active": false
}
```

| Field        | Rules                                                                 |
| ------------ | --------------------------------------------------------------------- |
| original_url | Same rules as when creating a link                                    |
| title        | Up to 255 characters. An empty string clears the title                |
| expires_at   | Future ISO 8601 date, or `null` to remove the expiry                  |
| is_active    | Boolean. `false` disables the link, `true` enables it                 |

### Success Response

**Status Code:** `200 OK`. Returns the updated link object with the message `URL updated successfully`.

### Error Responses

| Status | Message                                                                 | Cause                       |
| ------ | ----------------------------------------------------------------------- | --------------------------- |
| 400    | Nothing to update. Provide original_url, title, expires_at or is_active | Empty body                  |
| 400    | is_active must be true or false                                         | Not a boolean               |
| 400    | (validation message)                                                    | Invalid URL, title or expiry |
| 404    | URL not found                                                           | Unknown id                  |

---

## 5.5 Delete Link

### Endpoint

```
DELETE /api/urls/:id
```

### Description

Deletes the link. Its click records are deleted with it.

### Success Response

**Status Code:** `200 OK`

```json
{
  "success": true,
  "message": "URL deleted successfully"
}
```

### Error Responses

`400` invalid id, `404` link not found.

---

## 5.6 Link Analytics

### Endpoint

```
GET /api/urls/:id/analytics?range=7d
```

| Query parameter | Values              | Default | Description                      |
| --------------- | ------------------- | ------- | -------------------------------- |
| range           | `7d`, `30d`, `all`  | `7d`    | Time window. Other values return 400 |

### Success Response

**Status Code:** `200 OK`

```json
{
  "success": true,
  "message": "Analytics fetched successfully",
  "data": {
    "range": "7d",
    "totals": { "clicks": 20, "unique_visitors": 19 },
    "clicks_by_day": [
      { "date": "2026-10-30", "clicks": 1 },
      { "date": "2026-10-31", "clicks": 1 }
    ],
    "top_referrers": [
      { "name": "google.com", "clicks": 8 },
      { "name": "Direct", "clicks": 3 }
    ],
    "top_countries": [
      { "name": "AE", "clicks": 15 },
      { "name": "Unknown", "clicks": 1 }
    ],
    "devices": [{ "name": "desktop", "clicks": 12 }],
    "browsers": [{ "name": "Chrome", "clicks": 9 }],
    "operating_systems": [{ "name": "Windows", "clicks": 7 }]
  }
}
```

Notes:

- `clicks_by_day` has one entry for every day in the range, with `0` for days without clicks. For `all` it starts at the first click (at most 365 days back).
- `top_referrers` shows the referring hostname without `www.`. Clicks without a referrer are grouped as `Direct`.
- `top_countries` uses ISO 3166-1 alpha-2 codes. Clicks whose location could not be resolved are grouped as `Unknown`.
- Lists are sorted by clicks, highest first. Referrers and countries return up to 10 entries, browsers and operating systems up to 8, devices up to 5.
- `devices` values are `desktop`, `mobile` or `tablet`.

### Error Responses

`400` invalid id or range, `404` link not found.

---

## 5.7 Recent Clicks

### Endpoint

```
GET /api/urls/:id/clicks?page=1&limit=10
```

| Query parameter | Default | Description                         |
| --------------- | ------- | ----------------------------------- |
| page            | `1`     | Page number, starting at 1          |
| limit           | `10`    | Rows per page, from 1 to 50         |

### Description

Returns the 50 most recent clicks, newest first. Older clicks are not exposed by this endpoint. A page past the end returns an empty list.

### Success Response

**Status Code:** `200 OK`

```json
{
  "success": true,
  "message": "Clicks fetched successfully",
  "data": {
    "clicks": [
      {
        "id": 514,
        "clicked_at": "2026-11-05T08:17:34.000Z",
        "country": "AE",
        "city": "Dubai",
        "device_type": "mobile",
        "device_vendor": "Apple",
        "device_model": "iPhone",
        "browser": "Mobile Safari",
        "os": "iOS",
        "referrer": "t.co",
        "language": "ar-AE"
      }
    ],
    "page": 1,
    "page_size": 10,
    "total": 50,
    "total_pages": 5
  }
}
```

`country`, `city`, `device_vendor`, `device_model`, `referrer` and `language` are `null` when unknown. `total` is capped at 50.

### Error Responses

`400` invalid id, page or limit, `404` link not found.

---

## 5.8 Dashboard Stats

### Endpoint

```
GET /api/stats
```

### Success Response

**Status Code:** `200 OK`

```json
{
  "success": true,
  "message": "Stats fetched successfully",
  "data": {
    "total_links": 11,
    "active_links": 9,
    "total_clicks": 421,
    "clicks_today": 35,
    "top_link": {
      "id": 1,
      "title": "Summer Sale Campaign",
      "short_code": "summer-sale",
      "clicks": 90
    },
    "clicks_by_day": [{ "date": "2026-10-07", "clicks": 4 }]
  }
}
```

- `active_links` counts links that are enabled and not expired.
- `top_link` is `null` until a link has at least one click.
- `clicks_by_day` covers the last 30 days across all links, zero-filled.

---

## 5.9 Redirect

### Endpoint

```
GET /:shortCode
```

### Description

Looks up the short code (or custom alias).

- Active link: responds with `302 Found` and a `Location` header. After the response is sent, the click is recorded and `urls.clicks` is incremented. A failure while recording never affects the visitor.
- Unknown code: `404` with an HTML page.
- Expired or disabled link: `410 Gone` with an HTML page.

### Recorded Per Click

| Data            | Source                                                                    |
| --------------- | ------------------------------------------------------------------------- |
| Time            | Server time                                                               |
| Referrer        | `Referer` header, hostname only                                           |
| User agent      | `User-Agent` header (truncated to 512 characters)                         |
| Device          | Type (desktop, mobile, tablet), vendor and model, parsed with `ua-parser-js` |
| Browser and OS  | Parsed with `ua-parser-js`                                                |
| Language        | First language tag of the `Accept-Language` header                        |
| Country and city | Offline lookup of the client IP with `geoip-lite`                        |
| IP hash         | Salted SHA-256 of the client IP                                           |

The raw IP address is never stored. Local and private addresses have no location and are shown as "Unknown".

### Response Codes

| Status | Meaning                          |
| ------ | -------------------------------- |
| 302    | Redirect to the original URL     |
| 404    | Short link does not exist        |
| 410    | Link is expired or disabled      |

---

# 6. HTTP Status Codes

| Status Code | Meaning                                  |
| ----------- | ---------------------------------------- |
| 200         | Request successful                       |
| 201         | Link created                             |
| 302         | Redirect                                 |
| 400         | Invalid input                            |
| 404         | Resource not found                       |
| 409         | Conflict (alias already taken)           |
| 410         | Link expired or disabled                 |
| 429         | Too many requests                        |
| 500         | Server or database error                 |
| 503         | Could not generate a unique short code   |

Unknown routes under `/api` return `404` with `{ "success": false, "message": "Route not found" }`. A malformed JSON body returns `400` with `Invalid JSON in request body`.

---

# 7. API Flows

## Create a Link

```
Client -> POST /api/shorten -> validate -> INSERT into urls -> 201 with link
```

## Redirect and Track

```
Visitor -> GET /:shortCode -> find link -> check status
        -> 302 redirect sent
        -> (afterwards) INSERT into clicks, UPDATE urls.clicks
```

## View Analytics

```
Dashboard -> GET /api/stats + GET /api/urls
Link page -> GET /api/urls/:id + /analytics?range= + /clicks?page=
```

---

# 8. Summary

The API covers creating and managing links, redirecting visitors, and reading analytics. Every JSON response follows the same `{ success, message, data }` structure.

---

# Document Revision History

| Version | Date          | Description                                                                 |
| ------- | ------------- | --------------------------------------------------------------------------- |
| 1.0.0   | July 2026     | Initial API Design Document                                                 |
| 2.0.0   | November 2026 | Rewritten for the implemented API: analytics, link management, click details, rate limiting |

---
