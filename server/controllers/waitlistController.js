const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Adds an e-mail to the Supabase `waitlist` table for the expense analyzer.
 * Those on the list get 30 days of access when it launches. The e-mail is
 * never logged.
 */
export const joinWaitlist = async (c) => {
  const supabase = c.get("supabase");
  if (!supabase) return c.json({ error: "unavailable" }, 503);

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

  const { error } = await supabase.from("waitlist").insert([{ email, lang }]);
  // 23505 = unique_violation: already on the list, which is a success for the user.
  if (error && error.code !== "23505") {
    // Log only the code: error messages can echo the e-mail.
    console.error("waitlist insert failed:", error.code ?? "unknown");
    return c.json({ error: "internal_error" }, 500);
  }
  return c.json({ ok: true });
};
