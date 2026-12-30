const { products } = require("../lib/catalog");

const jsonHeaders = {
  "Content-Type": "application/json",
  apikey: process.env.SUPABASE_SERVICE_ROLE_KEY,
  Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`
};

function validEmail(value) {
  return typeof value === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

module.exports = async function createOrder(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Método não permitido." });
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    return res.status(503).json({ error: "Checkout temporariamente indisponível: banco de dados não configurado." });
  }

  const { items, customer } = req.body || {};
  if (!Array.isArray(items) || items.length < 1 || items.length > 30) {
    return res.status(400).json({ error: "Carrinho inválido." });
  }
  if (!customer || !validEmail(customer.email)) {
    return res.status(400).json({ error: "Informe um e-mail válido." });
  }

  const normalized = [];
  for (const item of items) {
    const id = Number(item && item.id);
    const quantity = Number(item && item.quantity);
    const product = products.find((entry) => entry.id === id);
    if (!product || !Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
      return res.status(400).json({ error: "Produto ou quantidade inválida." });
    }
    normalized.push({
      product_id: product.id,
      product_name: product.name,
      unit_price: product.price,
      quantity
    });
  }

  const total = Number(normalized.reduce(
    (sum, item) => sum + item.unit_price * item.quantity, 0
  ).toFixed(2));

  try {
    const baseUrl = supabaseUrl.replace(/\/$/, "");
    const orderResponse = await fetch(`${baseUrl}/rest/v1/orders?select=id,status,total_amount`, {
      method: "POST",
      headers: { ...jsonHeaders, Prefer: "return=representation" },
      body: JSON.stringify({
        customer_email: customer.email.trim().toLowerCase(),
        customer_name: typeof customer.name === "string" ? customer.name.trim().slice(0, 120) : null,
        total_amount: total,
        status: "pending"
      })
    });

    if (!orderResponse.ok) {
      console.error("Supabase order insert failed:", orderResponse.status);
      return res.status(502).json({ error: "Não foi possível registrar o pedido." });
    }

    const [order] = await orderResponse.json();
    const itemResponse = await fetch(`${baseUrl}/rest/v1/order_items`, {
      method: "POST",
      headers: { ...jsonHeaders, Prefer: "return=minimal" },
      body: JSON.stringify(normalized.map((item) => ({ ...item, order_id: order.id })))
    });

    if (!itemResponse.ok) {
      await fetch(`${baseUrl}/rest/v1/orders?id=eq.${order.id}`, {
        method: "DELETE",
        headers: jsonHeaders
      });
      console.error("Supabase order item insert failed:", itemResponse.status);
      return res.status(502).json({ error: "Não foi possível registrar os itens do pedido." });
    }

    return res.status(201).json({
      order: { id: order.id, status: order.status, total: Number(order.total_amount) },
      message: "Pedido registrado. O pagamento ainda não foi iniciado."
    });
  } catch (error) {
    console.error("Order creation failed:", error.message);
    return res.status(500).json({ error: "Erro interno ao registrar o pedido." });
  }
};
