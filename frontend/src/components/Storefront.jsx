import { useEffect, useRef, useState } from "react";
import { Icon } from "@iconify/react";
import { apiFetch } from "../api";
import { getProductImage } from "../productImages";

const TABS = [
  { id: "all", label: "All", icon: "lucide:shopping-bag" },
  { id: "winter", label: "Winter", icon: "lucide:snowflake", cats: ["winter-jacket", "thermals", "gloves-cap"] },
  { id: "tech", label: "Electronics", icon: "lucide:headphones", cats: ["speaker", "earbuds", "desk"] },
  { id: "sports", label: "Cricket", icon: "lucide:trophy", cats: ["cricket-gear"] },
  { id: "books", label: "Books", icon: "lucide:book-open", cats: ["books"] },
  { id: "spiritual", label: "Spiritual", icon: "lucide:flame", cats: ["spiritual", "skincare"] },
  { id: "snacks", label: "Treats", icon: "lucide:coffee", cats: ["kitchen", "snacks"] },
];

const PROMO_TILES = [
  { tab: "winter", badge: "Up to 40% OFF", title: "Winter Warmth", img: getProductImage("winter-jacket") },
  { tab: "tech", badge: "Starting ₹649", title: "Smart Gadgets", img: getProductImage("speaker") },
  { tab: "spiritual", badge: "Festive Picks", title: "Gifting Specials", img: getProductImage("spiritual") },
  { tab: "snacks", badge: "Cozy Combos", title: "Cocoa & Treats", img: getProductImage("snacks") },
];

/**
 * Festive e-commerce Storefront landing page:
 * Search, category tabs, festive promo tiles, Secret Santa Play banner,
 * real-image product grid, and floating View Cart bar.
 */
export default function Storefront({ session, onPlaySanta, onOpenSantaShop }) {
  const [products, setProducts] = useState([]);
  const [activeTab, setActiveTab] = useState("all");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState({});
  const [showCartModal, setShowCartModal] = useState(false);
  const [orderDone, setOrderDone] = useState(false);
  const tabRefs = useRef({});
  const [indicatorStyle, setIndicatorStyle] = useState({ left: 0, width: 0 });

  useEffect(() => {
    const el = tabRefs.current[activeTab];
    if (el) {
      setIndicatorStyle({ left: el.offsetLeft + 10, width: Math.max(24, el.offsetWidth - 20) });
    }
  }, [activeTab]);

  useEffect(() => {
    apiFetch("/products").then((d) => setProducts(d.products || [])).catch(() => {});
  }, []);

  const currentTab = TABS.find((t) => t.id === activeTab);
  const filtered = products.filter((p) => {
    const matchesTab = activeTab === "all" || currentTab?.cats?.includes(p.category);
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      (p.tags || []).some((t) => t.toLowerCase().includes(q));
    return matchesTab && matchesSearch;
  });

  function updateQty(id, delta) {
    setCart((prev) => {
      const nextQty = (prev[id] || 0) + delta;
      const copy = { ...prev };
      if (nextQty <= 0) delete copy[id];
      else copy[id] = nextQty;
      return copy;
    });
  }

  const productMap = Object.fromEntries(products.map((p) => [p.id, p]));
  const cartEntries = Object.entries(cart).filter(([, q]) => q > 0);
  const totalCount = cartEntries.reduce((s, [, q]) => s + q, 0);
  const totalAmt = cartEntries.reduce((s, [id, q]) => s + (productMap[id]?.price || 0) * q, 0);

  return (
    <div className="store-wrap">
      {/* Maroon Festive Store Header */}
      <div className="store-hero">
        <div className="store-delivery">
          <div>
            <div style={{ fontSize: "0.75rem", opacity: 0.9 }}>KrisKart in</div>
            <div style={{ fontSize: "1.35rem", fontWeight: 900, display: "inline-flex", alignItems: "center", gap: 6 }}>
              10 minutes <Icon icon="lucide:zap" width="18" />
            </div>
            <div style={{ fontSize: "0.78rem", opacity: 0.85 }}>
              {session ? `Group ${session.groupCode} • ${session.nickname}` : "Winter Gift Store • Pan India"}
            </div>
          </div>
          <button className="btn btn-gold-pill" onClick={onPlaySanta} type="button">
            <Icon icon="lucide:gift" width="16" /> {session ? "My Santa Group" : "Play Secret Santa"}
          </button>
        </div>

        <input
          className="store-search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder='Search "winter jacket", "speaker", "candle"...'
        />

        <div className="cat-tabs">
          {TABS.map((t) => (
            <button
              key={t.id}
              ref={(el) => (tabRefs.current[t.id] = el)}
              type="button"
              className={`cat-tab ${activeTab === t.id ? "active" : ""}`}
              onClick={() => setActiveTab(t.id)}
            >
              <Icon icon={t.icon} width="22" />
              <span>{t.label}</span>
            </button>
          ))}
          <span
            className="cat-indicator"
            style={{
              transform: `translateX(${indicatorStyle.left}px)`,
              width: `${indicatorStyle.width}px`,
            }}
            aria-hidden="true"
          />
        </div>
      </div>

      {/* Festive Banner */}
      <div className="xmas-banner">
        <div className="snowflakes" aria-hidden="true">❄ ❅ ❆ ❄ ❅</div>
        <div style={{ fontSize: "0.72rem", letterSpacing: 1.5, color: "#fde68a", fontWeight: 700 }}>
          IT&apos;S ALMOST
        </div>
        <div className="xmas-title">CHRISTMAS</div>
      </div>

      {/* Promo Tiles */}
      <div className="promo-grid">
        {PROMO_TILES.map((tile) => (
          <button
            key={tile.tab}
            type="button"
            className="promo-tile"
            onClick={() => setActiveTab(tile.tab)}
          >
            <span className="promo-badge">{tile.badge}</span>
            <div className="promo-title">{tile.title}</div>
            <img src={tile.img} alt={tile.title} className="promo-img" />
          </button>
        ))}
      </div>

      {/* Secret Santa Play Banner */}
      <div className="santa-play-banner">
        <div>
          <div className="santa-script">Secret Santa</div>
          <div style={{ fontWeight: 800, fontSize: "1rem", color: "#fff" }}>
            Let&apos;s play Secret Santa
          </div>
          <div style={{ fontSize: "0.8rem", color: "#d1fae5" }}>
            Draw names secretly, get smart gift bundles &amp; hide addresses!
          </div>
        </div>
        <button className="btn btn-red" onClick={onPlaySanta} type="button">
          {session ? "Open Group →" : "Play"}
        </button>
      </div>

      {/* Product Grid */}
      <div className="store-section">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <h3 style={{ margin: 0, color: "#fff" }}>
            {activeTab === "all" ? "Featured Winter Gifts" : `${currentTab?.label} Picks`} ({filtered.length})
          </h3>
          {session && (
            <button className="btn btn-outline" onClick={onOpenSantaShop} type="button">
              <Icon icon="lucide:gift" width="15" /> Shop for My Match
            </button>
          )}
        </div>

        <div className="store-grid">
          {filtered.map((p) => {
            const qty = cart[p.id] || 0;
            const mrp = Math.round(p.price * 1.35);
            return (
              <div className="store-card" key={p.id}>
                <div className="store-img-wrap">
                  <img src={getProductImage(p.category)} alt={p.name} className="store-img" />
                </div>
                <div className="store-card-body">
                  <div className="store-cat">{p.category}</div>
                  <div className="store-name">{p.name}</div>
                  <div className="store-price-row">
                    <div>
                      <span className="store-price">₹{p.price}</span>{" "}
                      <span className="store-mrp">₹{mrp}</span>
                    </div>
                    {qty === 0 ? (
                      <button className="btn-add" onClick={() => updateQty(p.id, 1)} type="button">
                        ADD
                      </button>
                    ) : (
                      <div className="qty-pill">
                        <button onClick={() => updateQty(p.id, -1)} type="button">-</button>
                        <span>{qty}</span>
                        <button onClick={() => updateQty(p.id, 1)} type="button">+</button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Floating View Cart Bar */}
      {totalCount > 0 && (
        <div className="floating-cart" onClick={() => setShowCartModal(true)}>
          <div>
            <strong>{totalCount} item{totalCount > 1 ? "s" : ""}</strong> • ₹{totalAmt}
          </div>
          <div style={{ fontWeight: 800 }}>View cart →</div>
        </div>
      )}

      {/* Quick Cart Modal */}
      {showCartModal && (
        <div className="modal-backdrop" onClick={() => setShowCartModal(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ marginTop: 0, color: "#fef3c7", display: "flex", alignItems: "center", gap: 8 }}>
              <Icon icon="lucide:shopping-cart" width="20" /> Your KrisKart Bag
            </h3>
            {orderDone ? (
              <div className="alert-info">Order placed! Happy gifting.</div>
            ) : (
              <>
                {cartEntries.map(([id, qty]) => {
                  const p = productMap[id];
                  if (!p) return null;
                  return (
                    <div className="member-row" style={{ color: "#fff", borderColor: "#1f513f" }} key={id}>
                      <span>{p.name} × {qty}</span>
                      <strong>₹{p.price * qty}</strong>
                    </div>
                  );
                })}
                <div style={{ display: "flex", justifyContent: "space-between", color: "#fde68a", fontWeight: 800, margin: "14px 0" }}>
                  <span>Total</span>
                  <span>₹{totalAmt}</span>
                </div>
                <div className="grid-2">
                  <button
                    className="btn btn-green"
                    onClick={() => {
                      setShowCartModal(false);
                      onPlaySanta();
                    }}
                    type="button"
                  >
                    <Icon icon="lucide:gift" width="16" /> Use Secret Santa
                  </button>
                  <button
                    className="btn btn-red"
                    onClick={() => {
                      setOrderDone(true);
                      setCart({});
                    }}
                    type="button"
                  >
                    Place Quick Order
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
