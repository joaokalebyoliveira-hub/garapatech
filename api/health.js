module.exports = function health(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Método não permitido." });
  }

  const databaseConfigured = Boolean(
    process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
  );
  const paymentsConfigured = Boolean(process.env.MP_ACCESS_TOKEN);

  return res.status(200).json({
    service: "GarapaTECH API",
    status: "online",
    integrations: {
      database: databaseConfigured ? "configured" : "not_configured",
      payments: paymentsConfigured ? "configured" : "not_configured"
    }
  });
};
