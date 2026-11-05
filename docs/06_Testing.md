# URL Shortener with Analytics

**Project:** URL Shortener with Analytics  
**Version:** 1.0.0  
**Author:** Syed Khush  
**Status:** In Development  
**Document:** Testing Plan  
**Last Updated:** July 2026

---

# 1. Introduction

This document defines the testing strategy for the URL Shortener with Analytics application.

The purpose of testing is to verify that every feature works as expected, handles invalid input correctly, and provides a stable user experience.

Testing will be performed throughout development using manual testing and Postman for API testing.

---

# 2. Testing Objectives

The testing process aims to verify:

- All application features work correctly.
- APIs return expected responses.
- Invalid inputs are handled properly.
- Database operations are successful.
- URL redirection functions correctly.
- Analytics are recorded accurately.

---

# 3. Testing Scope

The following areas will be tested.

- Frontend
- Backend APIs
- Database
- URL Redirection
- Analytics
- Input Validation
- Error Handling

---

# 4. Testing Tools

| Tool               | Purpose               |
| ------------------ | --------------------- |
| Postman            | API Testing           |
| Google Chrome      | Frontend Testing      |
| MySQL Workbench    | Database Verification |
| Visual Studio Code | Development           |

---

# 5. Test Cases

## 5.1 Create Short URL

| Test Case   | Expected Result                | Status     |
| ----------- | ------------------------------ | ---------- |
| Valid URL   | Short URL created successfully | ⬜ Pending |
| Empty Input | Validation error displayed     | ⬜ Pending |
| Invalid URL | Validation error displayed     | ⬜ Pending |

---

## 5.2 Redirect URL

| Test Case         | Expected Result          | Status     |
| ----------------- | ------------------------ | ---------- |
| Valid Short URL   | Redirect to original URL | ⬜ Pending |
| Invalid Short URL | 404 Error                | ⬜ Pending |

---

## 5.3 Dashboard

| Test Case           | Expected Result           | Status     |
| ------------------- | ------------------------- | ---------- |
| Display URLs        | All URLs displayed        | ⬜ Pending |
| Display Click Count | Correct click count shown | ⬜ Pending |

---

## 5.4 Analytics

| Test Case         | Expected Result              | Status     |
| ----------------- | ---------------------------- | ---------- |
| Display Browser   | Browser shown correctly      | ⬜ Pending |
| Display Device    | Device shown correctly       | ⬜ Pending |
| Display Referrer  | Referrer shown correctly     | ⬜ Pending |
| Display Timestamp | Correct click time displayed | ⬜ Pending |

---

# 6. API Testing

The following endpoints will be tested.

| Method | Endpoint                  | Status     |
| ------ | ------------------------- | ---------- |
| POST   | /api/urls                 | ⬜ Pending |
| GET    | /api/urls                 | ⬜ Pending |
| GET    | /api/analytics/:shortCode | ⬜ Pending |
| GET    | /:shortCode               | ⬜ Pending |

---

# 7. Database Testing

The following database operations will be verified.

| Operation                | Expected Result         | Status     |
| ------------------------ | ----------------------- | ---------- |
| Insert URL               | Record inserted         | ⬜ Pending |
| Retrieve URL             | Correct record returned | ⬜ Pending |
| Insert Analytics         | Analytics stored        | ⬜ Pending |
| Foreign Key Relationship | Relationship maintained | ⬜ Pending |

---

# 8. Input Validation Testing

The application should reject invalid inputs.

| Input              | Expected Result  | Status     |
| ------------------ | ---------------- | ---------- |
| Empty URL          | Validation Error | ⬜ Pending |
| Invalid URL        | Validation Error | ⬜ Pending |
| Missing Short Code | 404 Error        | ⬜ Pending |

---

# 9. Error Handling Testing

The application should display appropriate errors.

| Scenario      | Expected Result       | Status     |
| ------------- | --------------------- | ---------- |
| Invalid URL   | Error Message         | ⬜ Pending |
| URL Not Found | 404 Page              | ⬜ Pending |
| Server Error  | Internal Server Error | ⬜ Pending |

---

# 10. Browser Testing

The application should work correctly on:

- Google Chrome
- Microsoft Edge

Status

⬜ Pending

---

# 11. Responsive Testing

The application should display correctly on:

- Desktop
- Tablet
- Mobile

Status

⬜ Pending

---

# 12. Test Execution Log

| Date | Module | Result | Remarks |
| ---- | ------ | ------ | ------- |
| -    | -      | -      | -       |

---

# 13. Known Issues

No known issues at the time of writing this document.

---

# 14. Summary

Testing will be performed throughout the development process to ensure the application behaves correctly under normal usage and invalid input scenarios.

Each completed feature will be tested before moving to the next development phase.

---

# 15. Manual Test Checklist (Version 2.0)

Use a development database loaded with `database/seed.sql`. Start the server (`npm run dev` in `server/`) and the client (`npm run dev` in `client/`). Tick each item.

## 15.1 Database

- [ ] `schema.sql` runs on an empty server and creates `urls` and `clicks`.
- [ ] On a database from the old schema, `migration_001` and then `migration_002` run without errors.
- [ ] Running each migration a second time also succeeds.
- [ ] `seed.sql` loads about 10 links and 420 clicks, and `urls.clicks` matches the number of click rows per link.

## 15.2 Creating links

- [ ] Landing page: paste a URL and click Shorten. A result card appears with a short URL, Copy, View details and a QR code.
- [ ] A URL without `https://` (for example `example.com/page`) is accepted.
- [ ] Options: title, custom alias and expiry are saved and shown on the link page.
- [ ] A duplicate alias shows "This custom alias is already taken".
- [ ] A reserved alias (`dashboard`) is rejected.
- [ ] `ftp://example.com` is rejected.
- [ ] A link to the app's own address (your `BASE_URL`) is rejected.
- [ ] `http://localhost:3000` and `http://192.168.1.10` are rejected.
- [ ] An expiry date in the past is rejected.
- [ ] Creating more than 20 links within 15 minutes returns a "Too many links" message (lower `RATE_LIMIT_MAX` to test faster).

## 15.3 Redirects and tracking

- [ ] Opening a short URL redirects to the destination.
- [ ] The click count on the dashboard increases by one after a redirect.
- [ ] A new row appears in Recent clicks with the right time, browser and OS.
- [ ] Open the short link from a phone: device shows as mobile with its vendor and model, and the OS and browser are correct.
- [ ] Open the link from a page on another site: the referrer shows that site's hostname. Typing the URL directly shows "Direct".
- [ ] Opening from your own computer shows location "Unknown" (local address).
- [ ] An unknown short code (`/doesnotexist`) shows the 404 page.
- [ ] A disabled link shows the 410 "This link is disabled" page.
- [ ] A link past its expiry shows the 410 "This link has expired" page.
- [ ] The redirect feels instant (the click is saved afterwards).
- [ ] In the database, `clicks.ip_hash` holds a 64-character hash and no column contains the real IP.

## 15.4 Dashboard

- [ ] Four stat cards show total links, total clicks, clicks today and the top link; hovering the top link shows its full title.
- [ ] The 30-day clicks chart renders a single blue line.
- [ ] The links table shows title, short URL, destination, status badge, clicks, 7-day sparkline and created date.
- [ ] Links with an expiry show "Expires ..." or "Expired ..." under the status.
- [ ] Search finds links by title, URL and short code; clearing it restores the list.
- [ ] Status filter (Active, Expired, Disabled) and sort (Newest, Oldest, Most clicks) work.
- [ ] The Copy button copies the short URL and shows a toast.
- [ ] Delete opens a confirmation dialog; Cancel keeps the link, Delete removes it and shows a toast.
- [ ] Clicking a link title opens its details page.
- [ ] With no links, the empty state with a "Shorten a link" button is shown.
- [ ] With the server stopped, an error card with Retry is shown, and Retry works once the server is back.

## 15.5 Link details

- [ ] Header shows title, status badge, short URL with copy button, destination and dates.
- [ ] Stat cards show total clicks, last 7 days, unique visitors and last click.
- [ ] The range control (7 days, 30 days, All time) changes the chart, referrers, countries and breakdowns.
- [ ] Top referrers and Top countries show bars; countries use full names (no flags) and unknown locations show "Unknown".
- [ ] Devices, Browsers and Operating systems donuts render with a legend and percentages; names such as macOS and iOS keep their capitalization.
- [ ] The QR code scans to the short URL, and Download PNG saves a file.
- [ ] Recent clicks lists up to 50 clicks, 10 per page; Previous and Next work and are disabled at the ends.
- [ ] A link with no clicks shows "No clicks yet" messages instead of empty charts.
- [ ] Edit: change title, destination and expiry; the page updates and the short URL stays the same.
- [ ] Edit: clear the expiry field and save; the expiry disappears.
- [ ] Edit: change only the title of an already expired link; it saves without an expiry error.
- [ ] Disable turns the badge gray and the button becomes Enable; the short URL shows the 410 page. Enable restores it.
- [ ] Delete asks for confirmation, removes the link and returns to the dashboard.
- [ ] `/links/99999` shows "Link not found"; `/links/abc` also shows it.
- [ ] `/some/unknown/page` shows the 404 page.

## 15.6 Responsive layout

Test at about 390 px wide (browser device mode or a phone).

- [ ] The navbar collapses into a menu button, and the menu opens and closes.
- [ ] Landing page: input and button stack; Options fields stack.
- [ ] Dashboard: stat cards form two columns; the table shows title, short URL, status, clicks and actions without sideways scrolling of the page.
- [ ] Link details: actions fit on one row, charts fit the screen, Recent clicks scrolls sideways inside its card.
- [ ] No page has a horizontal scrollbar.

## 15.7 API (Postman)

- [ ] Import the collection and the Tinyroute Local environment, then run the whole collection; all requests and tests pass.

## 15.8 Build

- [ ] `npm run lint` and `npm run build` in `client/` finish without errors or warnings.
- [ ] The landing page does not download the chart code (check the Network tab); opening the dashboard does.

---

# Document Revision History

| Version | Date          | Description                                |
| ------- | ------------- | ------------------------------------------ |
| 1.0.0   | July 2026     | Initial Testing Plan                       |
| 2.0.0   | November 2026 | Added the manual test checklist for v2.0   |

---
