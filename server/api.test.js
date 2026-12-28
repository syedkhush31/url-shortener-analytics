// End-to-end check of the API against the database in .env (run schema.sql first):  npm test
// It only creates and deletes its own link.
const test = require("node:test");
const assert = require("node:assert");

process.env.BASE_URL = "https://sho.rt";
const app = require("./app");
const db = require("./config/db");

test("create, redirect, analytics, edit and delete a link", async (t) => {
  const server = app.listen(0);
  t.after(async () => {
    server.close();
    await db.end();
  });
  const origin = `http://localhost:${server.address().port}`;
  const call = async (method, path, body) => {
    const res = await fetch(origin + path, {
      method,
      redirect: "manual",
      headers: { "Content-Type": "application/json", "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Version/17.0 Mobile/15E148 Safari/604.1" },
      body: body && JSON.stringify(body),
    });
    const text = await res.text();
    const json = res.headers.get("content-type")?.includes("json") ? JSON.parse(text) : null;
    return { status: res.status, location: res.headers.get("location"), data: json?.data };
  };

  const alias = `Test-${Date.now()}`;
  const link = { original_url: "https://example.com/a?b=1", custom_alias: alias, title: "It's a test" };
  const created = await call("POST", "/api/shorten", link);
  assert.equal(created.status, 201);
  assert.equal(created.data.short_url, `https://sho.rt/${alias}`);
  assert.equal(created.data.is_active, true);
  const { id } = created.data;
  assert.equal(typeof id, "number");

  // The same alias is refused, also in another letter case
  assert.equal((await call("POST", "/api/shorten", { ...link, custom_alias: alias.toLowerCase() })).status, 409);

  const before = (await call("GET", "/api/stats")).data;
  for (const code of [alias, alias.toUpperCase()]) {
    const visit = await call("GET", `/${code}`);
    assert.equal(visit.status, 302);
    assert.equal(visit.location, link.original_url);
  }
  const after = (await call("GET", "/api/stats")).data;
  assert.equal(after.total_clicks, before.total_clicks + 2);
  assert.equal(after.clicks_today, before.clicks_today + 2);
  assert.equal(after.clicks_by_day.at(-1).clicks, after.clicks_today);

  const details = (await call("GET", `/api/urls/${id}`)).data;
  assert.deepEqual([details.clicks, details.clicks_7d, details.clicks_30d, details.unique_visitors], [2, 2, 2, 1]);

  for (const range of ["7d", "30d", "all"]) {
    const { data } = await call("GET", `/api/urls/${id}/analytics?range=${range}`);
    assert.deepEqual(data.totals, { clicks: 2, unique_visitors: 1 });
    assert.equal(data.clicks_by_day.at(-1).clicks, 2);
    assert.deepEqual(data.devices, [{ name: "mobile", clicks: 2 }]);
    assert.deepEqual(data.top_referrers, [{ name: "Direct", clicks: 2 }]);
  }
  const page = (await call("GET", `/api/urls/${id}/clicks?page=2&limit=1`)).data;
  assert.deepEqual([page.clicks.length, page.total, page.total_pages], [1, 2, 2]);
  const listed = (await call("GET", "/api/urls")).data.find((row) => row.id === id);
  assert.equal(listed.sparkline.at(-1), 2);

  const edited = await call("PATCH", `/api/urls/${id}`, { is_active: false, title: "New" });
  assert.deepEqual([edited.data.status, edited.data.title], ["disabled", "New"]);
  assert.equal((await call("GET", `/${alias}`)).status, 410);

  assert.equal((await call("DELETE", `/api/urls/${id}`)).status, 200);
  assert.equal((await call("DELETE", `/api/urls/${id}`)).status, 404);
  assert.equal((await call("GET", `/${alias}`)).status, 404);
  assert.equal((await call("GET", "/api/urls/99999999999999999999")).status, 400);
});
