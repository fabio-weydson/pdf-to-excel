export const submitFeedback = async (c) => {
  const t = c.get("t");
  const supabase = c.get("supabase");

  let name, email, message, rating;

  try {
    const contentType = c.req.header("content-type") || "";
    if (contentType.includes("application/json")) {
      const body = await c.req.json();
      name = body.name;
      email = body.email;
      message = body.message;
      rating = body.rating;
    } else {
      const body = await c.req.parseBody();
      name = body.name;
      email = body.email;
      message = body.message;
      rating = body.rating;
    }
  } catch (e) {
    console.error("Error parsing feedback body:", e);
    return c.json(
      { error: t("invalid_request") || "Invalid request body" },
      400,
    );
  }

  if (!message || !supabase) {
    return c.json(
      { error: t("missing_params") || "Message or client missing" },
      400,
    );
  }

  try {
    const { data, error } = await supabase.from("feedbacks").insert([
      {
        name,
        email,
        message,
        rating: rating ? parseInt(rating) : null,
        created_at: new Date(),
      },
    ]);

    if (error) {
      console.error("Feedback insert error:", error);
      return c.json(
        { error: t("feedback_error") || "Error saving feedback" },
        500,
      );
    }

    return c.json({
      message: t("feedback_saved") || "Feedback received",
    });
  } catch (err) {
    console.error("Feedback internal error:", err);
    return c.json(
      { error: t("internal_error") || "Internal server error" },
      500,
    );
  }
};
