const { products } = require("../lib/catalog");

module.exports = function listProducts(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Método não permitido." });
  }

  return res.status(200).json({
    products: products.map(({ id, category, name, price, tag, stars, img }) => ({
      id, category, name, price, tag, stars, img
    }))
  });
};
