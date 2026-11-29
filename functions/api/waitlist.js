/**
 * Drop-in /api/waitlist handler. Not live until you deploy it.
 *
 * Cloudflare Pages: place this file at functions/api/waitlist.js
 * and bind a D1 database as `DB`. Create the table once:
 *
 *   CREATE TABLE IF NOT EXISTS waitlist (
 *     email TEXT PRIMARY KEY,
 *     country TEXT NOT NULL,
 *     country_other TEXT,
 *     source TEXT,
 *     model TEXT,
 *     created_at TEXT
 *   );
 *
 * This is written so it is easy to wire. It does not talk to Higgsfield
 * or Shopify. Without a D1 binding it returns 501 so the front end stays honest.
 */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const COUNTRIES = new Set(["United States", "United Arab Emirates", "Other"]);

function json(status, payload) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

async function readBody(request) {
  const ctype = (request.headers.get("content-type") || "").split(";")[0].trim();
  if (ctype === "application/x-www-form-urlencoded") {
    const text = await request.text();
    return Object.fromEntries(new URLSearchParams(text));
  }
  return request.json();
}

export async function handleWaitlist(request, env = {}) {
  if (request.method !== "POST") return json(405, { ok: false, reason: "method" });

  let data;
  try {
    data = await readBody(request);
  } catch {
    return json(400, { ok: false, reason: "invalid" });
  }

  if (String(data.company || "").trim()) return json(200, { ok: true });

  const email = String(data.email || "").trim().toLowerCase();
  const country = String(data.country || "").trim();
  const countryOther = country === "Other" ? String(data.country_other || "").trim().slice(0, 80) : "";
  const source = String(data.source || "list").trim().slice(0, 40) || "list";
  const model = String(data.model || "inferno").trim().slice(0, 40) || "inferno";
  const createdAt = String(data.created_at || "").trim() || new Date().toISOString();

  if (!EMAIL_RE.test(email) || email.length > 254 || !COUNTRIES.has(country)) {
    return json(400, { ok: false, reason: "invalid" });
  }

  if (!env.DB) return json(501, { ok: false, reason: "unavailable" });

  await env.DB.prepare(
    `INSERT INTO waitlist (email, country, country_other, source, model, created_at)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6)
     ON CONFLICT(email) DO NOTHING`,
  )
    .bind(email, country, countryOther, source, model, createdAt)
    .run();

  return json(200, { ok: true });
}

// Cloudflare Pages Function entry.
export async function onRequestPost(context) {
  return handleWaitlist(context.request, context.env);
}

export async function onRequest(context) {
  if (context.request.method === "POST") return onRequestPost(context);
  return json(405, { ok: false, reason: "method" });
}
