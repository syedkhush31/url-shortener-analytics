const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const layout = ({ code, title, message }) => `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="robots" content="noindex" />
  <title>${escapeHtml(title)} · Linkly</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100vh; display: flex; align-items: center; justify-content: center;
      padding: 24px; background: #f5f6f8; color: #1f2937;
      font-family: Inter, "Segoe UI", system-ui, -apple-system, sans-serif;
    }
    .card {
      max-width: 440px; width: 100%; text-align: center; background: #fff;
      border: 1px solid #e5e7eb; border-radius: 16px; padding: 48px 32px;
      box-shadow: 0 10px 30px rgba(15, 23, 42, 0.06);
    }
    .code { font-size: 64px; font-weight: 800; color: #4f46e5; line-height: 1; }
    h1 { margin: 16px 0 8px; font-size: 22px; }
    p { color: #6b7280; line-height: 1.6; }
    a {
      display: inline-block; margin-top: 28px; padding: 12px 22px; border-radius: 10px;
      background: #4f46e5; color: #fff; text-decoration: none; font-weight: 600;
    }
  </style>
</head>
<body>
  <main class="card">
    <div class="code">${escapeHtml(code)}</div>
    <h1>${escapeHtml(title)}</h1>
    <p>${escapeHtml(message)}</p>
    <a href="/">Go to Linkly</a>
  </main>
</body>
</html>`;

const notFoundPage = () =>
  layout({
    code: "404",
    title: "Link not found",
    message:
      "This short link does not exist. Check the address for typos or ask the sender for a new link.",
  });

const unavailablePage = (reason) =>
  layout({
    code: "410",
    title:
      reason === "expired" ? "This link has expired" : "This link is disabled",
    message:
      reason === "expired"
        ? "The owner set an expiry date on this link and it has passed."
        : "The owner has turned this link off. Please contact them for more information.",
  });

module.exports = { notFoundPage, unavailablePage };
