import { useEffect, useState } from "react";
import { Icon } from "@iconify/react";
import { apiFetch } from "../api";
import { getProductImage } from "../productImages";

/**
 * Shop screen: Sticky budget bar, Best Bundles (1-click add),
 * matched & catalog products, and server-synced SantaCart.
 */
export default function Shop({ session, onBackReveal, onGoCheckout }) {
  const [assignment, setAssignment] = useState(null);
  const [bundles, setBundles] = useState([]);
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState({}); // { productId: qty }
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    setError("");
    Promise.all([
      apiFetch("/my-assignment", { session }),
      apiFetch("/bundles", { session }),
      apiFetch("/products", { session }),
    ])
      .then(([a, b, p]) => {
        setAssignment(a);
        setBundles(b.bundles || []);
        setProducts(p.products || []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [session.memberId, session.groupCode]);

  if (loading) return <div className="card">Loading Santa&apos;s store...</div>;
  if (error && !assignment) return <div className="alert-err">{error}</div>;

  const budget = assignment?.yourBudget || 0;
  const productMap = Object.fromEntries(products.map((p) => [p.id, p]));
  const cartItems = Object.entries(cart)
    .filter(([, qty]) => qty > 0)
    .map(([productId, qty]) => ({ productId, qty }));
  const total = cartItems.reduce(
    (sum, it) => sum + (productMap[it.productId]?.price || 0) * it.qty,
    0
  );
  const remaining = budget - total;
  const overBy = Math.max(0, total - budget);
  const pct = budget > 0 ? Math.min(100, Math.round((total / budget) * 100)) : 0;

  async function syncCart(nextCart) {
    setError("");
    setBusy(true);
    const items = Object.entries(nextCart)
      .filter(([, qty]) => qty > 0)
      .map(([productId, qty]) => ({ productId, qty }));
    try {
      await apiFetch("/cart", { method: "PUT", session, body: { items } });
      setCart(nextCart);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function handleAddProduct(productId) {
    const next = { ...cart, [productId]: (cart[productId] || 0) + 1 };
    syncCart(next);
  }

  function handleUpdateQty(productId, delta) {
    const nextQty = (cart[productId] || 0) + delta;
    const next = { ...cart };
    if (nextQty <= 0) delete next[productId];
    else next[productId] = nextQty;
    syncCart(next);
  }

  function handleAddBundle(bundle) {
    const next = {};
    for (const item of bundle.items) {
      next[item.id] = (next[item.id] || 0) + 1;
    }
    syncCart(next);
  }

  const receiver = assignment?.receiver || {};
  const needWords = (receiver.needs || []).map((s) => s.toLowerCase());
  const likeWords = (receiver.likes || []).map((s) => s.toLowerCase());

  const matchesReceiver = (p) => {
    const text = `${p.name} ${p.category} ${(p.tags || []).join(" ")}`.toLowerCase();
    return (
      needWords.some((w) => text.includes(w) || w.includes(p.category.replace("-", " "))) ||
      likeWords.some((w) => (p.tags || []).some((t) => t.toLowerCase() === w) || text.includes(w))
    );
  };

  const matchedProducts = products.filter(matchesReceiver);
  const otherProducts = products.filter((p) => !matchesReceiver(p));

  return (
    <div>
      {/* Sticky Budget Bar */}
      <div className="sticky-budget">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
          <div>
            <div style={{ fontSize: "0.8rem", opacity: 0.9 }}>
              Shopping for <strong>{receiver.nickname}</strong> ({receiver.city})
            </div>
            <div style={{ fontWeight: 800, fontSize: "1rem" }}>
              In Cart: ₹{total} / ₹{budget} &nbsp;
              {overBy > 0 ? (
                <span style={{ color: "#fecaca" }}>(Over by ₹{overBy} — extra is on you!)</span>
              ) : (
                <span style={{ color: "#fde68a" }}>(Left: ₹{remaining})</span>
              )}
            </div>
          </div>
          <button
            className="btn btn-red"
            disabled={busy || cartItems.length === 0}
            onClick={() => onGoCheckout({ cartItems, total, budget, receiver, products: productMap })}
            type="button"
          >
            Checkout ({cartItems.reduce((s, i) => s + i.qty, 0)}) →
          </button>
        </div>
        <div className="progress-track">
          <div
            className="progress-fill"
            style={{
              width: `${pct}%`,
              background: overBy > 0 ? "#ef4444" : "var(--gold)",
            }}
          />
        </div>
      </div>

      {error && <div className="alert-err">{error}</div>}

      {/* Best Bundles */}
      {bundles.length > 0 && (
        <div className="card">
          <h3 style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Icon icon="lucide:sparkles" width="18" /> Best Gift Bundles Under ₹{budget}
          </h3>
          <div className="bundle-grid">
            {bundles.map((b, idx) => (
              <div className="bundle-card" key={idx}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span className="tag tag-ok">{b.matchPercent}% Match</span>
                  <span className="tag tag-wait">You saved ₹{b.saved}</span>
                </div>
                <ul className="bundle-items">
                  {b.items.map((it) => (
                    <li key={it.id}>
                      {it.emoji} {it.name} — <strong>₹{it.price}</strong>
                    </li>
                  ))}
                </ul>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 8 }}>
                  <strong>Total: ₹{b.total}</strong>
                  <button
                    className="btn btn-green"
                    style={{ padding: "7px 12px", fontSize: "0.85rem" }}
                    disabled={busy}
                    onClick={() => handleAddBundle(b)}
                    type="button"
                  >
                    + Add Bundle
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Cart Summary */}
      {cartItems.length > 0 && (
        <div className="card">
          <h3 style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Icon icon="lucide:shopping-cart" width="18" /> Your SantaCart
          </h3>
          {cartItems.map(({ productId, qty }) => {
            const p = productMap[productId];
            if (!p) return null;
            return (
              <div className="member-row" key={productId}>
                <div>
                  {p.emoji} <strong>{p.name}</strong> (₹{p.price})
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <button className="pill" onClick={() => handleUpdateQty(productId, -1)} disabled={busy} type="button">-</button>
                  <strong>{qty}</strong>
                  <button className="pill" onClick={() => handleUpdateQty(productId, 1)} disabled={busy} type="button">+</button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Matched Products */}
      {matchedProducts.length > 0 && (
        <div className="card">
          <h3 style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Icon icon="lucide:target" width="18" /> Matches {receiver.nickname}&apos;s Needs &amp; Likes
          </h3>
          <div className="product-grid">
            {matchedProducts.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                overBudget={p.price > remaining}
                busy={busy}
                onAdd={() => handleAddProduct(p.id)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Rest of Catalog */}
      <div className="card">
        <h3 style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Icon icon="lucide:snowflake" width="18" /> More Winter Gifts
        </h3>
        <div className="product-grid">
          {otherProducts.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              overBudget={p.price > remaining}
              busy={busy}
              onAdd={() => handleAddProduct(p.id)}
            />
          ))}
        </div>
      </div>

      <button className="btn btn-outline" onClick={onBackReveal} type="button">
        ← Back to Reveal
      </button>
    </div>
  );
}

function ProductCard({ product, overBudget, busy, onAdd }) {
  return (
    <div className="product-card">
      <div className="store-img-wrap" style={{ marginBottom: 8 }}>
        <img src={getProductImage(product.category)} alt={product.name} className="store-img" />
      </div>
      <div style={{ fontWeight: 700, margin: "4px 0", fontSize: "0.9rem" }}>{product.name}</div>
      <div className="muted">{product.category}</div>
      <div style={{ fontWeight: 800, color: "var(--green-dark)", margin: "6px 0" }}>
        ₹{product.price}
      </div>
      {overBudget && (
        <div style={{ marginBottom: 6 }}>
          <span className="tag tag-admin">Exceeds Budget</span>
        </div>
      )}
      <button
        className="btn btn-red"
        style={{ width: "100%", padding: "8px", fontSize: "0.85rem" }}
        disabled={busy}
        onClick={onAdd}
        type="button"
      >
        Add to SantaCart
      </button>
    </div>
  );
}
