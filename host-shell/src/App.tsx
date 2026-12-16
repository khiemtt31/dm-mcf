import { useEffect, useState } from "react";
import { loadSafeRemote } from "./SafeRemoteLoader";

const RemoteCatalog = loadSafeRemote(
  () => import("catalogApp/Catalog"),
  "Product Catalog",
);
const RemoteCart = loadSafeRemote(
  () => import("cartApp/Cart"),
  "Shopping Cart",
);

export default function App() {
  const [cartCount, setCartCount] = useState(0);

  useEffect(() => {
    const onAdd = () => setCartCount((c) => c + 1);
    const onClear = () => setCartCount(0);

    window.addEventListener("mfe:cart:add", onAdd);
    window.addEventListener("mfe:cart:clear", onClear);
    return () => {
      window.removeEventListener("mfe:cart:add", onAdd);
      window.removeEventListener("mfe:cart:clear", onClear);
    };
  }, []);

  return (
    <div
      style={{
        maxWidth: 960,
        margin: "0 auto",
        padding: 24,
        fontFamily: "system-ui, sans-serif",
      }}
    >
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "12px 20px",
          background: "#0f172a",
          color: "white",
          borderRadius: 8,
          marginBottom: 24,
        }}
      >
        <h1 style={{ margin: 0, fontSize: 20 }}>
          🛍️ TechShop Host Shell (Port 3000)
        </h1>
        <div style={{ fontWeight: 600 }}>Cart Items: {cartCount}</div>
      </header>

      <main
        style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}
      >
        <RemoteCatalog />
        <RemoteCart />
      </main>
    </div>
  );
}
