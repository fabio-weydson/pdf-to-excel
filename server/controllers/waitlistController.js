const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Adds an e-mail to the waitlist for the expense analyzer. Those on the list get
 * 30 days of access when it launches. The e-mail is never logged.
 */
export const joinWaitlist = async (c) => {
  const db = c.env?.METRICS;
  if (!db) return c.json({ error: "unavailable" }, 503);

  let body;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "invalid_request" }, 400);
  }

  const email = String(body?.email ?? "").trim().toLowerCase();
  const lang = body?.lang === "en" ? "en" : "pt-BR";

  if (body?.consent !== true) {
    return c.json({ error: "consent_required" }, 400);
  }
  if (email.length > 254 || !EMAIL_RE.test(email)) {
    return c.json({ error: "invalid_email" }, 400);
  }

  try {
    await db
      .prepare("INSERT INTO waitlist (email, lang) VALUES (?1, ?2) ON CONFLICT (email) DO NOTHING")
      .bind(email, lang)
      .run();
    return c.json({ ok: true });
  } catch (err) {
    console.error("waitlist insert failed:", err.message);
    return c.json({ error: "internal_error" }, 500);
  }
};
