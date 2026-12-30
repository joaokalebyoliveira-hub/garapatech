const test = require("node:test");
const assert = require("node:assert/strict");
const createOrder = require("../api/orders");
const { products } = require("../lib/catalog");

function createResponse() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; }
  };
}

async function invoke({ method = "POST", body = {}, configured = true, fetchImpl } = {}) {
  const previousUrl = process.env.SUPABASE_URL;
  const previousKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const previousFetch = global.fetch;

  if (configured) {
    process.env.SUPABASE_URL = "https://example.supabase.co";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "test-only-secret";
  } else {
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  }

  if (fetchImpl) global.fetch = fetchImpl;

  const req = { method, body };
  const res = createResponse();

  try {
    await createOrder(req, res);
    return res;
  } finally {
    if (previousUrl === undefined) delete process.env.SUPABASE_URL;
    else process.env.SUPABASE_URL = previousUrl;
    if (previousKey === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    else process.env.SUPABASE_SERVICE_ROLE_KEY = previousKey;
    global.fetch = previousFetch;
  }
}

test("rejects methods other than POST", async () => {
  const res = await invoke({ method: "GET" });
  assert.equal(res.statusCode, 405);
  assert.equal(res.headers.Allow, "POST");
});

test("returns 503 when Supabase is not configured", async () => {
  const res = await invoke({ configured: false });
  assert.equal(res.statusCode, 503);
});

test("rejects an empty cart", async () => {
  const res = await invoke({ body: { items: [], customer: { email: "client@example.com" } } });
  assert.equal(res.statusCode, 400);
});

test("rejects invalid email addresses", async () => {
  const res = await invoke({ body: { items: [{ id: 1, quantity: 1 }], customer: { email: "invalid" } } });
  assert.equal(res.statusCode, 400);
});

test("rejects customer names above the allowed limit", async () => {
  const res = await invoke({
    body: {
      items: [{ id: 1, quantity: 1 }],
      customer: { name: "x".repeat(121), email: "client@example.com" }
    }
  });
  assert.equal(res.statusCode, 400);
});

test("calculates prices from the server catalog, not browser values", async () => {
  let rpcPayload;
  const res = await invoke({
    body: {
      items: [{ id: 1, quantity: 2, price: 0.01, name: "Produto adulterado" }],
      customer: { name: " Cliente ", email: " CLIENT@example.com " }
    },
    fetchImpl: async (url, options) => {
      assert.match(url, /rpc\/create_store_order$/);
      rpcPayload = JSON.parse(options.body);
      return {
        ok: true,
        json: async () => ({ id: "order-test", status: "pending", total_amount: products[0].price * 2 })
      };
    }
  });

  assert.equal(res.statusCode, 201);
  assert.equal(rpcPayload.p_items[0].unit_price, products[0].price);
  assert.equal(rpcPayload.p_total_amount, Number((products[0].price * 2).toFixed(2)));
  assert.equal(rpcPayload.p_customer_email, "client@example.com");
  assert.equal(rpcPayload.p_customer_name, "Cliente");
});
