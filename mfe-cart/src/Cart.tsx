import { useEffect, useState } from "react";

type Product = { id: number; name: string; price: number };

export default function Cart() {
  const [items, setItems] = useState<Product[]>([]);
  const [crashed, setCrashed] = useState(false);

  useEffect(() => {
    const onAdd = (e: Event) => {
      const product = (e as CustomEvent<Product>).detail;
      setItems((prev) => [...prev, product]);
    };
    window.addEventListener("mfe:cart:add", onAdd);
    return () => window.removeEventListener("mfe:cart:add", onAdd);
  }, []);

  if (crashed) {
    throw new Error("Simulated Cart MFE runtime crash!");
  }

  const total = items.reduce((sum, item) => sum + item.price, 0);

  const clearCart = () => {
    setItems([]);
    window.dispatchEvent(new CustomEvent("mfe:cart:clear"));
  };

  return (
    <div style={{ padding: 16, border: "2px solid #10b981", borderRadius: 8 }}>
      <h2 style={{ marginTop: 0 }}>🛒 Shopping Cart (Port 3002)</h2>
      {items.length === 0 ? (
        <p style={{ color: "#64748b" }}>
          Cart is empty. Add items from Catalog.
        </p>
      ) : (
        <ul>
          {items.map((item, idx) => (
            <li key={idx}>
              {item.name} — ${item.price}
            </li>
          ))}
        </ul>
      )}
      <p>
        <strong>Total: ${total}</strong>
      </p>
      <div style={{ display: "flex", gap: 8 }}>
        <button onClick={clearCart} disabled={items.length === 0}>
          Clear Cart
        </button>
        <button
          onClick={() => setCrashed(true)}
          style={{
            background: "#ef4444",
            color: "white",
            border: "none",
            padding: "6px 12px",
            borderRadius: 4,
          }}
        >
          💥 Simulate Crash
        </button>
      </div>
    </div>
  );
}
