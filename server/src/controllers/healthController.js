export function health(_req, res) {
  res.json({
    success: true,
    data: { status: "ok" },
    message: "Service is healthy",
  });
}
