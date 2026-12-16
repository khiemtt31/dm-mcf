const PRODUCTS = [
  { id: 1, name: "Mechanical Keyboard", price: 120 },
  { id: 2, name: '27" 4K Monitor', price: 350 },
  { id: 3, name: "Wireless Mouse", price: 65 },
];

export default function Catalog() {
  const addToCart = (product: (typeof PRODUCTS)[number]) => {
    window.dispatchEvent(new CustomEvent("mfe:cart:add", { detail: product }));
  };

  return (
    <div style={{ padding: 16, border: "2px solid #3b82f6", borderRadius: 8 }}>
      <h2 style={{ marginTop: 0 }}>📦 Product Catalog (Port 3001)</h2>
      <div style={{ display: "grid", gap: 12 }}>
        {PRODUCTS.map((p) => (
          <div
            key={p.id}
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: 12,
              background: "#f8fafc",
              borderRadius: 6,
            }}
          >
            <div>
              <strong>{p.name}</strong>
              <div style={{ color: "#475569" }}>${p.price}</div>
            </div>
            <button onClick={() => addToCart(p)}>Add to Cart</button>
          </div>
        ))}
      </div>
    </div>
  );
}
