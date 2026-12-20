import { useEffect, useState } from "react";
import { Icon } from "@iconify/react";
import { apiFetch, loadSantaCart, saveSantaCart } from "../api";
import { getProductImage } from "../productImages";

const BUDGET_TILES = [
  { max: 499, label: "₹499" },
  { max: 999, label: "₹999" },
  { max: 1499, label: "₹1499" },
];

/**
 * Secret Santa Gifting shop page:
 * - Crimson festive header with "Delivering to <Giftee>" pill & search toggle
 * - "Pick what they'll love" horizontal card rail (prioritizing giftee's matches)
 * - Candy-cane bordered "Shop By Budget" tiles (Under ₹499 / ₹999 / ₹1499)
 * - Best Gift Bundles from backend /bundles
 * - Filtered catalog grid + sticky budget bar & checkout
 */
export default function Shop({ session, onBackReveal, onGoCheckout }) {
  const [assignment, setAssignment] = useState(null);
  const [bundles, setBundles] = useState([]);
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState(() => loadSantaCart(session.groupCode, session.memberId)); // { productId: qty }
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [query, setQuery] = useState("");
  const [budgetFilter, setBudgetFilter] = useState(null);

  useEffect(() => {
    setLoading(true);
    setError("");
    setCart(loadSantaCart(session.groupCode, session.memberId));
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

  if (loading) return <div className="card">Loading Secret Santa gifting...</div>;
  if (error && !assignment) return <div className="alert-err">{error}</div>;

  const budget = assignment?.yourBudget || 0;
  const receiver = assignment?.receiver || {};
  const productMap = Object.fromEntries(products.map((p) => [p.id, p]));
  const cartItems = Object.entries(cart)
    .filter(([, qty]) => qty > 0)
    .map(([productId, qty]) => ({ productId, qty }));
  const totalCount = cartItems.reduce((s, i) => s + i.qty, 0);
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
      saveSantaCart(session.groupCode, session.memberId, nextCart);
      setCart(nextCart);
      await apiFetch("/cart", { method: "PUT", session, body: { items } });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function handleAdd(productId) {
    syncCart({ ...cart, [productId]: (cart[productId] || 0) + 1 });
  }

  function handleDelta(productId, delta) {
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
  const pickRail = matchedProducts.length >= 3
    ? matchedProducts
    : [...matchedProducts, ...products.filter((p) => !matchesReceiver(p))].slice(0, 8);

  const q = query.trim().toLowerCase();
  const filteredCatalog = products.filter((p) => {
    if (budgetFilter && p.price > budgetFilter) return false;
    if (!q) return true;
    return `${p.name} ${p.category} ${(p.tags || []).join(" ")}`.toLowerCase().includes(q);
  });

  return (
    <div className="ssg-page">
      {/* Crimson Festive Hero Header */}
      <div className="ssg-hero">
        <div className="ssg-sparkles" aria-hidden="true" />
        <div className="ssg-nav">
          <button className="ssg-circle-btn" onClick={onBackReveal} type="button" title="Back">
            <Icon icon="lucide:arrow-left" width="19" />
          </button>

          <div className="ssg-deliver-pill">
            <div className="ssg-deliver-top">
              Delivering to {receiver.nickname}
              <Icon icon="lucide:chevron-down" width="14" />
            </div>
            <div className="ssg-deliver-sub">
              {receiver.city} • exact address kept secret
            </div>
          </div>

          <button
            className="ssg-circle-btn"
            onClick={() => setShowSearch((s) => !s)}
            type="button"
            title="Search gifts"
          >
            <Icon icon={showSearch ? "lucide:x" : "lucide:search"} width="18" />
          </button>
        </div>

        {showSearch && (
          <div className="ssg-search-wrap">
            <Icon icon="lucide:search" width="16" color="#6b7280" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search gifts for ${receiver.nickname}...`}
              autoFocus
            />
          </div>
        )}

        <div className="ssg-hero-title">
          <div>SECRET SANTA</div>
          <div className="ssg-hero-title-sub">GIFTING</div>
        </div>
        <div className="ssg-hero-arc" aria-hidden="true" />
      </div>

      {/* White Curved Body */}
      <div className="ssg-body">
        {error && <div className="alert-err" style={{ margin: "0 14px 12px" }}>{error}</div>}

        {/* Horizontal Pick Rail */}
        <section className="ssg-section">
          <div className="ssg-ornate-heading">
            <span className="ssg-flourish">✦</span>
            Pick what they&apos;ll love
            <span className="ssg-flourish">✦</span>
          </div>

          <div className="ssg-rail">
            {pickRail.map((p) => (
              <RailGiftCard
                key={p.id}
                product={p}
                qty={cart[p.id] || 0}
                busy={busy}
                onAdd={() => handleAdd(p.id)}
                onDelta={(d) => handleDelta(p.id, d)}
              />
            ))}
          </div>
        </section>

        {/* Candy-cane Shop By Budget Band */}
        <section className="ssg-budget-band">
          <div className="ssg-ornate-heading ssg-ornate-red">
            <span className="ssg-flourish-gold">✦</span>
            Shop By Budget
            <span className="ssg-flourish-gold">✦</span>
          </div>
          <div className="ssg-budget-tiles">
            {BUDGET_TILES.map((t) => {
              const active = budgetFilter === t.max;
              return (
                <button
                  key={t.max}
                  type="button"
                  className={`ssg-budget-tile${active ? " active" : ""}`}
                  onClick={() => setBudgetFilter(active ? null : t.max)}
                >
                  <span className="ssg-bt-top">UNDER</span>
                  <span className="ssg-bt-price">{t.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Smart Bundles */}
        {bundles.length > 0 && (
          <section className="ssg-section">
            <div className="ssg-sub-head">
              <Icon icon="lucide:sparkles" width="18" color="#8a1420" />
              <span>Best Bundles Under ₹{budget}</span>
            </div>
            <div className="ssg-bundle-grid">
              {bundles.map((b, idx) => (
                <div className="ssg-bundle-card" key={idx}>
                  <div className="ssg-bundle-top">
                    <span className="ssg-bundle-match">{b.matchPercent}% Match</span>
                    <span className="ssg-bundle-saved">Saved ₹{b.saved}</span>
                  </div>

                  {/* Visual Combo Photo Strip */}
                  <div className="ssg-combo-strip">
                    {b.items.map((it, i) => {
                      const cat = productMap[it.id]?.category || it.category;
                      return (
                        <div className="ssg-combo-thumb-group" key={it.id}>
                          {i > 0 && <span className="ssg-combo-plus">+</span>}
                          <div className={`ssg-combo-thumb${it.id === "p21" ? " gita-studio-stage" : ""}`}>
                            <img
                              src={getProductImage(cat, it.id)}
                              alt={it.name}
                              className={it.id === "p21" ? "gita-book-3d" : ""}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Itemized Combo List with Mini Photos */}
                  <div className="ssg-combo-list">
                    {b.items.map((it) => {
                      const cat = productMap[it.id]?.category || it.category;
                      return (
                        <div className="ssg-combo-row" key={it.id}>
                          <img
                            src={getProductImage(cat, it.id)}
                            alt={it.name}
                            className="ssg-combo-mini-img"
                          />
                          <span className="ssg-combo-name">{it.name}</span>
                          <strong className="ssg-combo-price">₹{it.price}</strong>
                        </div>
                      );
                    })}
                  </div>

                  <div className="ssg-bundle-footer">
                    <div>
                      <div className="ssg-bundle-total-label">Combo Total</div>
                      <div className="ssg-bundle-total">₹{b.total}</div>
                    </div>
                    <button
                      className="btn btn-green ssg-bundle-add-btn"
                      disabled={busy}
                      onClick={() => handleAddBundle(b)}
                      type="button"
                    >
                      + Add Combo
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Filtered Gift Grid */}
        <section className="ssg-section">
          <div className="ssg-sub-head" style={{ justifyContent: "space-between" }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <Icon icon="lucide:gift" width="18" color="#8a1420" />
              {budgetFilter ? `Gifts Under ₹${budgetFilter}` : "All Gifts"} ({filteredCatalog.length})
            </span>
            {budgetFilter && (
              <button
                type="button"
                className="ssg-clear-btn"
                onClick={() => setBudgetFilter(null)}
              >
                Show all
              </button>
            )}
          </div>

          <div className="ssg-grid">
            {filteredCatalog.map((p) => (
              <RailGiftCard
                key={p.id}
                product={p}
                qty={cart[p.id] || 0}
                busy={busy}
                compact
                onAdd={() => handleAdd(p.id)}
                onDelta={(d) => handleDelta(p.id, d)}
              />
            ))}
          </div>
        </section>
      </div>

      {/* Sticky Budget & Checkout Bar */}
      <div className="ssg-checkout-bar">
        <div className="ssg-cb-info">
          <div className="ssg-cb-nums">
            <span>₹{total}</span> / ₹{budget}
            {overBy > 0 ? (
              <span className="ssg-cb-over"> • Over by ₹{overBy}</span>
            ) : (
              <span className="ssg-cb-left"> • ₹{remaining} left</span>
            )}
          </div>
          <div className="progress-track" style={{ marginTop: 4, height: 6 }}>
            <div
              className="progress-fill"
              style={{
                width: `${pct}%`,
                background: overBy > 0 ? "#ef4444" : "#e3c267",
              }}
            />
          </div>
        </div>
        <button
          className="btn btn-santa-primary ssg-cb-btn"
          disabled={busy || totalCount === 0}
          onClick={() => onGoCheckout({ cartItems, total, budget, receiver, products: productMap })}
          type="button"
        >
          {totalCount > 0 ? `Checkout (${totalCount})` : "Add a gift"}
        </button>
      </div>
    </div>
  );
}

function RailGiftCard({ product, qty, busy, compact, onAdd, onDelta }) {
  const mrp = Math.round(product.price * 1.45);
  const off = mrp - product.price;

  return (
    <div className={`ssg-card${compact ? " ssg-card-compact" : ""}`}>
      <div className={`ssg-card-img-wrap${product.id === "p21" ? " gita-studio-stage" : ""}`}>
        <img
          src={getProductImage(product.category, product.id)}
          alt={product.name}
          className={`ssg-card-img${product.id === "p21" ? " gita-book-3d" : ""}`}
        />
      </div>

      <div className="ssg-card-action-row">
        <span className="ssg-card-meta">1 unit</span>
        {qty > 0 ? (
          <div className="ssg-qty-pill">
            <button type="button" disabled={busy} onClick={() => onDelta(-1)}>-</button>
            <span>{qty}</span>
            <button type="button" disabled={busy} onClick={() => onDelta(1)}>+</button>
          </div>
        ) : (
          <button type="button" className="ssg-add-btn" disabled={busy} onClick={onAdd}>
            ADD
          </button>
        )}
      </div>

      <div className="ssg-price-row">
        <span className="ssg-price-pill">₹{product.price}</span>
        <span className="ssg-mrp">₹{mrp}</span>
      </div>
      <div className="ssg-off">₹{off} OFF</div>
      <div className="ssg-card-name">{product.name}</div>

      <div className="ssg-tags">
        <span className="ssg-tag">{product.category}</span>
        {(product.tags || []).slice(0, 1).map((t) => (
          <span className="ssg-tag" key={t}>{t}</span>
        ))}
      </div>
    </div>
  );
}
