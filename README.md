# Tinyroute

A full-stack URL shortener with click analytics. Create short links, track who clicks them, and manage everything from a dashboard.

Built with **React (Vite)**, **Node.js / Express** and **MySQL**.

![Dashboard](screenshots/frontend/dashboard.png)

---

## Features

### Links

- Short links with random codes (`nanoid`) or custom aliases
- Optional title and expiry date on every link
- Edit the destination, title or expiry without changing the short URL
- Disable and re-enable a link; delete with confirmation
- Link status: active, expired or disabled
- QR code for every link, downloadable as PNG
- Rate limiting on link creation
- Blocks non-http(s) URLs, links to this service itself and local or private addresses

### Redirects

- Fast `302` redirect; the click is recorded after the response is sent
- HTML 404 page for unknown links
- HTML 410 page for expired or disabled links

### Analytics

- Dashboard totals: links, active links, total clicks, clicks today, top link
- Clicks per day for all links (30 days) and per link (7 days, 30 days or all time)
- Top referrers and top countries
- Device, browser and operating system breakdowns
- Unique visitors (counted from hashed IPs)
- Recent clicks table (latest 50, paginated): time, location, device, browser, OS, referrer
- Per click: country and city (offline lookup with `geoip-lite`), device vendor and model, browser language

### Privacy

- Raw IP addresses are never stored. Each click keeps only a salted SHA-256 hash of the IP (used for unique visitor counts) plus the country and city resolved at click time.
- Local and private addresses resolve to "Unknown".

### Interface

- Landing page, dashboard and link details pages with client-side routing
- Charts with recharts: line charts, sparklines and donut charts
- Loading skeletons, empty states, error states and toast notifications
- Responsive layout down to phone width
- Pages and chart code are loaded on demand

---

## Screenshots

### Landing page

![Landing page](screenshots/frontend/landing.png)

### Link details

![Link details](screenshots/frontend/link-details.png)

---

## Tech Stack

| Layer    | Technology                                                                          |
| -------- | ----------------------------------------------------------------------------------- |
| Frontend | React 19, Vite, React Router, Axios, recharts, qrcode.react, react-hot-toast, react-icons |
| Backend  | Node.js, Express 5, mysql2 (promise pool), nanoid, express-rate-limit, ua-parser-js, geoip-lite |
| Database | MySQL 8                                                                             |
| Tools    | Git, Postman, Visual Studio Code                                                    |

---

## Project Structure

```text
.
├── client/                 React + Vite app
│   └── src/
│       ├── components/     Reusable UI (charts, modals, tables)
│       ├── config/         Brand name, chart colors
│       ├── pages/          Landing, Dashboard, LinkDetails, NotFound
│       ├── services/       API client
│       ├── styles/         global.css
│       └── utils/          Formatting and clipboard helpers
├── server/                 Express API
│   ├── config/             MySQL connection pool
│   ├── controllers/        urlController, statsController
│   ├── middleware/         Rate limiter
│   ├── routes/             API routes
│   └── utils/              URL validation, click parsing, HTML pages, dates
├── database/               schema.sql, migrations, seed.sql
├── docs/                   Design documents
├── postman/                Postman collection and environment
└── screenshots/
```

---

## Setup

### Requirements

- Node.js 18 or newer
- MySQL 8

### 1. Database

**New database**

```bash
mysql -u root -p < database/schema.sql
```

On Windows PowerShell, the `<` operator is not supported. Use this instead:

```powershell
mysql -u root -p -e "source database/schema.sql"
```

**Existing database** (created before analytics were added): apply the migrations in order, once each. Running one twice is safe.

```bash
mysql -u root -p url_shortener_db < database/migration_001_analytics.sql
mysql -u root -p url_shortener_db < database/migration_002_click_details.sql
```

PowerShell:

```powershell
mysql -u root -p url_shortener_db -e "source database/migration_001_analytics.sql"
mysql -u root -p url_shortener_db -e "source database/migration_002_click_details.sql"
```

Clicks recorded before a migration keep empty values for the columns it added (shown as "Unknown").

**Sample data (optional)**: about 10 links and 420 clicks over the last 30 days.

```bash
mysql -u root -p url_shortener_db < database/seed.sql
```

`seed.sql` deletes all existing links and clicks first. Use it on a development database only.

### 2. Server

```bash
cd server
cp .env.example .env     # then edit the values
npm install
npm run dev              # or: npm start
```

The API runs on `http://localhost:5000` by default.

### 3. Client

```bash
cd client
cp .env.example .env     # optional, only needed if the API is not on port 5000
npm install
npm run dev
```

Open `http://localhost:5173`.

Production build: `npm run build` (output in `client/dist`).

---

## Environment Variables

### Server (`server/.env`)

| Variable                | Required | Default     | Description                                                                 |
| ----------------------- | -------- | ----------- | --------------------------------------------------------------------------- |
| `PORT`                  | No       | `5000`      | Port the API listens on                                                     |
| `DB_HOST`               | Yes      |             | MySQL host                                                                  |
| `DB_USER`               | Yes      |             | MySQL user                                                                  |
| `DB_PASSWORD`           | Yes      |             | MySQL password                                                              |
| `DB_NAME`               | Yes      |             | Database name (`url_shortener_db`)                                          |
| `BASE_URL`              | In production | `http://localhost:<PORT>` | Public URL used to build short links. No trailing slash. Links pointing at this host are rejected |
| `IP_HASH_SALT`          | Recommended | development salt | Secret salt for hashing visitor IPs. Set a long random value in production |
| `RATE_LIMIT_MAX`        | No       | `20`        | Links one IP may create per window                                          |
| `RATE_LIMIT_WINDOW_MIN` | No       | `15`        | Rate limit window in minutes                                                |
| `TRUST_PROXY`           | No       |             | Set when behind a proxy or load balancer (for example `1`) so the real client IP is used for rate limiting and location |
| `NODE_ENV`              | No       |             | Set to `production` to require `BASE_URL`                                   |

### Client (`client/.env`)

| Variable       | Required | Default                    | Description      |
| -------------- | -------- | -------------------------- | ---------------- |
| `VITE_API_URL` | No       | `http://localhost:5000/api` | Base URL of the API |

---

## API

All JSON responses use the shape `{ success, message, data }`. Errors return `{ success: false, message }`. Full details are in [docs/04_API_Design.md](docs/04_API_Design.md).

| Method | Endpoint                         | Description                                                   |
| ------ | -------------------------------- | ------------------------------------------------------------- |
| POST   | `/api/shorten`                   | Create a short link (rate limited)                            |
| GET    | `/api/urls`                      | List all links with status and 7-day sparkline                |
| GET    | `/api/urls/:id`                  | One link with its totals                                      |
| PATCH  | `/api/urls/:id`                  | Edit destination, title, expiry or active flag                |
| DELETE | `/api/urls/:id`                  | Delete a link and its clicks                                  |
| GET    | `/api/urls/:id/analytics`        | Clicks per day and breakdowns. Query: `range=7d\|30d\|all`    |
| GET    | `/api/urls/:id/clicks`           | Latest 50 clicks, paginated. Query: `page`, `limit`           |
| GET    | `/api/stats`                     | Dashboard totals and clicks per day for the last 30 days      |
| GET    | `/:shortCode`                    | Redirect (302), or an HTML 404 / 410 page                     |

---

## Postman

Import both files from the `postman/` folder:

- `Tinyroute.postman_collection.json`: every endpoint with example bodies and tests
- `Tinyroute.local.postman_environment.json`: sets `base_url` to `http://localhost:5000`

Select the **Tinyroute Local** environment and run **Shorten a link** first. Its test script saves `link_id` and `short_code`, which the other requests use. To run the whole collection with the Postman runner, keep the requests in their folder order: the last folder, Cleanup, disables and then deletes the link.

---

## Documentation

| Document                                                   | Contents              |
| ---------------------------------------------------------- | --------------------- |
| [docs/01_Requirements.md](docs/01_Requirements.md)         | Requirements          |
| [docs/02_System_Design.md](docs/02_System_Design.md)       | System design         |
| [docs/03_Database_Design.md](docs/03_Database_Design.md)   | Database design       |
| [docs/04_API_Design.md](docs/04_API_Design.md)             | API reference         |
| [docs/05_UI_UX_Design.md](docs/05_UI_UX_Design.md)         | UI and UX design      |
| [docs/06_Testing.md](docs/06_Testing.md)                   | Test plan and manual test checklist |

The early planning documents (01, 02, 05) describe the original version; 03, 04 and 06 are current.

---

## Author

**Syed Khush**

Computer Science Engineer

GitHub: [@syedkhush31](https://github.com/syedkhush31)

## License

MIT. See [LICENSE](LICENSE).
