export function notFound(_req, res) {
  res.status(404).json({ error: "Not found" });
}

export function errorHandler(err, _req, res, _next) {
  if (err?.name === "ZodError") {
    return res.status(400).json({ error: "Validation failed", details: err.issues });
  }
  const status = err.status || 500;
  const message = status >= 500 ? "Internal server error" : err.message || "Request failed";
  if (status >= 500) {
    console.error(err);
  }
  res.status(status).json({ error: message });
}
