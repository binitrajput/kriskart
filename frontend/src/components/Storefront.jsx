import { useEffect, useRef, useState } from "react";
import { Icon } from "@iconify/react";
import { apiFetch, getSavedSessions } from "../api";
import { getProductImage } from "../productImages";
import {
  DeliveryAddressSheet,
  loadSavedAddresses,
  PAYMENT_METHODS,
  PaymentMethodSheet,
  SantaCapIcon,
} from "./CartSheets";
import FestiveBanner from "./FestiveBanner";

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
  { tab: "winter", badge: "Up to 40% OFF", title: "Winter Warmth", img: getProductImage("winter-jacket", "p01") },
  { tab: "tech", badge: "Starting ₹649", title: "Smart Gadgets", img: getProductImage("speaker", "p06") },
  { tab: "spiritual", badge: "Festive Picks", title: "Gifting Specials", img: getProductImage("spiritual", "p14") },
  { tab: "books", badge: "Sacred Classic", title: "Bhagavad Gita", img: getProductImage("books", "p21") },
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
  const [cart, setCart] = useState(() => {
    try {
      const raw = JSON.parse(localStorage.getItem("kriskart_store_cart") || "{}");
      return raw && typeof raw === "object" ? raw : {};
    } catch {
      return {};
    }
  });
  const [showCartModal, setShowCartModal] = useState(false);
  const [orderDone, setOrderDone] = useState(false);
  const [paymentId, setPaymentId] = useState("gpay");
  const [showPaySheet, setShowPaySheet] = useState(false);
  const [showAddrSheet, setShowAddrSheet] = useState(false);
  const [selectedAddr, setSelectedAddr] = useState("saved_0");
  const [savedAddresses, setSavedAddresses] = useState(() => loadSavedAddresses());
  const [realGiftees, setRealGiftees] = useState([]);
  const currentPay = PAYMENT_METHODS.find((m) => m.id === paymentId) || PAYMENT_METHODS[0];
  const chosenGiftee = selectedAddr.startsWith("giftee_")
    ? realGiftees.find((g) => `giftee_${g.groupCode}` === selectedAddr) || null
    : null;
  const chosenSaved =
    !chosenGiftee && selectedAddr.startsWith("saved_")
      ? savedAddresses[Number(selectedAddr.replace("saved_", ""))] || savedAddresses[0]
      : null;

  useEffect(() => {
    const saved = getSavedSessions();
    const byCode = new Map();
    for (const s of saved) {
      if (!byCode.has(s.groupCode)) byCode.set(s.groupCode, s);
    }
    const list = Array.from(byCode.values());
    if (list.length === 0) return;

    Promise.all(
      list.map(async (sess) => {
        try {
          const [res, grp] = await Promise.all([
            apiFetch("/my-assignment", { session: sess }),
            apiFetch("/group", { session: sess }).catch(() => null),
          ]);
          if (res?.receiver?.nickname) {
            return {
              groupCode: sess.groupCode,
              groupName: grp?.name || sess.groupName || sess.groupCode,
              nickname: res.receiver.nickname,
              city: res.receiver.city || "City hidden",
            };
          }
          return null;
        } catch {
          return null;
        }
      })
    ).then((results) => setRealGiftees(results.filter(Boolean)));
  }, [session?.groupCode, session?.memberId]);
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
      try {
        localStorage.setItem("kriskart_store_cart", JSON.stringify(copy));
      } catch {}
      return copy;
    });
  }

  const productMap = Object.fromEntries(products.map((p) => [p.id, p]));
  const cartEntries = Object.entries(cart).filter(([, q]) => q > 0);
  const totalCount = cartEntries.reduce((s, [, q]) => s + q, 0);
  const totalAmt = cartEntries.reduce((s, [id, q]) => s + (productMap[id]?.price || 0) * q, 0);

  return (
    <div className="store-wrap">
      {/* Maroon Festive Store Header (Full-bleed on desktop) */}
      <div className="store-hero">
        <div className="store-hero-inner">
          <div className="store-delivery">
            <div className="store-brand-block">
              <div style={{ fontSize: "0.75rem", opacity: 0.9 }}>KrisKart in</div>
              <div style={{ fontSize: "1.35rem", fontWeight: 900, display: "inline-flex", alignItems: "center", gap: 6 }}>
                10 minutes <Icon icon="lucide:zap" width="18" />
              </div>
              <div style={{ fontSize: "0.78rem", opacity: 0.85 }}>
                {session ? `Group ${session.groupCode} • ${session.nickname}` : "Winter Gift Store • Pan India"}
              </div>
            </div>

            <input
              className="store-search store-search-desktop"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder='Search "winter jacket", "speaker", "candle"...'
            />

            <div className="store-header-actions">
              <button className="btn btn-gold-pill" onClick={onPlaySanta} type="button">
                <Icon icon="lucide:gift" width="16" /> {session ? "My Santa Group" : "Play Secret Santa"}
              </button>
              <button
                className="btn store-header-cart-btn"
                onClick={() => setShowCartModal(true)}
                type="button"
                aria-label="Open cart"
              >
                <Icon icon="lucide:shopping-cart" width="17" />
                <span>{totalCount > 0 ? `Cart (${totalCount})` : "Cart"}</span>
              </button>
            </div>
          </div>

          <input
            className="store-search store-search-mobile"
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
      </div>

      <div className="store-body-inner">
        {/* Desktop 2-column Hero: Festive Lottie Banner + Secret Santa CTA */}
        <div className="store-hero-split">
          <FestiveBanner />

          <div className="santa-play-banner">
            <div>
              <div
                className="santa-wordmark-img"
                role="img"
                aria-label="Secret Santa"
              />
              <div className="santa-play-copy">
                <div style={{ fontWeight: 800, fontSize: "1.02rem", color: "#fff" }}>
                  Let&apos;s play Secret Santa
                </div>
                <div style={{ fontSize: "0.82rem", color: "#d1fae5", marginTop: 2 }}>
                  Draw names secretly, get smart gift bundles &amp; hide addresses!
                </div>
              </div>
            </div>
            <button className="btn btn-red santa-play-btn" onClick={onPlaySanta} type="button">
              Play
            </button>
          </div>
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
              <div className={tile.tab === "books" ? "promo-book-wrap" : ""}>
              <img src={tile.img} alt={tile.title} className={`promo-img${tile.tab === "books" ? " gita-book-3d" : ""}`} />
            </div>
            </button>
          ))}
        </div>

      {/* Product Grid */}
      <div className="store-section">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <h3 className="store-section-title">
            {activeTab === "all" ? "Featured Winter Gifts" : `${currentTab?.label} Picks`} ({filtered.length})
          </h3>
          {session && (
            <button className="btn store-match-btn" onClick={onOpenSantaShop} type="button">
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
                <div className={`store-img-wrap${p.id === "p21" ? " gita-studio-stage" : ""}`}>
                  <img
                    src={getProductImage(p.category, p.id)}
                    alt={p.name}
                    className={`store-img${p.id === "p21" ? " gita-book-3d" : ""}`}
                  />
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

      <footer className="store-footer">
        <div>
          <strong>KrisKart</strong> • Budget-fair Secret Santa gifting
        </div>
        <div className="store-footer-sub">
          Powered by AWS Lambda, API Gateway &amp; DynamoDB (ap-south-1)
        </div>
      </footer>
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

      {/* Quick Cart Modal (White Checkout Sheet with Photos, Address & UPI Picker) */}
      {showCartModal && (
        <div className="chk-sheet-backdrop" onClick={() => setShowCartModal(false)}>
          <div className="chk-sheet chk-cart-sheet" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="chk-sheet-close"
              onClick={() => setShowCartModal(false)}
              aria-label="Close"
            >
              <Icon icon="lucide:x" width="18" />
            </button>
            <h3 className="chk-sheet-title" style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Icon icon="lucide:shopping-bag" width="20" color="#15803d" /> Your KrisKart Cart
            </h3>

            {orderDone ? (
              <div style={{ textAlign: "center", padding: "18px 8px" }}>
                <Icon icon="lucide:check-circle-2" width="44" color="#15803d" />
                <div style={{ fontWeight: 800, fontSize: "1.1rem", marginTop: 8, color: "#111827" }}>
                  Order placed via {currentPay.label}!
                </div>
                <div style={{ color: "#6b7280", fontSize: "0.88rem", marginTop: 4 }}>
                  Happy gifting.
                </div>
              </div>
            ) : (
              <>
                <div className="chk-items-list" style={{ maxHeight: "40vh", overflowY: "auto" }}>
                  {cartEntries.map(([id, qty]) => {
                    const p = productMap[id];
                    if (!p) return null;
                    const mrp = Math.round(p.price * 1.35);
                    return (
                      <div className="chk-item-row" key={id}>
                        <div className="chk-item-img-wrap">
                          <img
                            src={getProductImage(p.category, p.id)}
                            alt={p.name}
                            className="chk-item-img"
                            style={id === "p21" ? { objectPosition: "center top" } : undefined}
                          />
                        </div>
                        <div className="chk-item-info">
                          <div className="chk-item-name">{p.name}</div>
                          <div className="chk-item-meta">1 unit • {p.category}</div>
                        </div>
                        <div className="chk-item-right">
                          <div className="chk-qty-stepper">
                            <button type="button" onClick={() => updateQty(id, -1)}>-</button>
                            <span>{qty}</span>
                            <button type="button" onClick={() => updateQty(id, 1)}>+</button>
                          </div>
                          <div className="chk-item-price">
                            <span className="chk-item-mrp">₹{mrp * qty}</span>{" "}
                            <strong>₹{p.price * qty}</strong>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="chk-bill-row chk-bill-grand" style={{ marginTop: 12 }}>
                  <span>Total</span>
                  <span>₹{totalAmt}</span>
                </div>

                <button
                  type="button"
                  className="chk-addr-bar"
                  style={{ marginTop: 10 }}
                  onClick={() => setShowAddrSheet(true)}
                >
                  <span className="chk-addr-bar-icon">
                    {chosenSaved ? (
                      <Icon icon="lucide:home" width="18" color="#b45309" />
                    ) : (
                      <SantaCapIcon size={48} />
                    )}
                  </span>
                  <span className="chk-addr-bar-text">
                    <strong>
                      Delivering to{" "}
                      {chosenGiftee
                        ? chosenGiftee.nickname
                        : chosenSaved
                        ? chosenSaved.label || "Home"
                        : "Select address"}
                    </strong>
                    <span>
                      {chosenGiftee
                        ? `${chosenGiftee.city} • Giftee's hidden address`
                        : chosenSaved
                        ? chosenSaved.line || chosenSaved.city
                        : "Tap Change to pick delivery address"}
                    </span>
                  </span>
                  <span className="chk-change-link">Change</span>
                </button>

                <div className="chk-pay-cta-row" style={{ marginTop: 10 }}>
                  <button
                    type="button"
                    className="chk-pay-trigger"
                    onClick={() => setShowPaySheet(true)}
                  >
                    <span className="chk-pay-mini">
                      <Icon icon={currentPay.icon} width="18" />
                    </span>
                    <span className="chk-pay-trigger-text">
                      <span className="chk-pay-using">PAY USING</span>
                      <strong>
                        {currentPay.short} <Icon icon="lucide:chevron-down" width="12" />
                      </strong>
                    </span>
                  </button>
                  <button
                    type="button"
                    className="chk-place-btn"
                    onClick={() => {
                      setOrderDone(true);
                      setCart({});
                      try {
                        localStorage.removeItem("kriskart_store_cart");
                      } catch {}
                    }}
                  >
                    Place Order • ₹{totalAmt}
                  </button>
                </div>

                <button
                  className="chk-santa-link"
                  onClick={() => {
                    setShowCartModal(false);
                    onPlaySanta();
                  }}
                  type="button"
                >
                  <Icon icon="lucide:gift" width="15" /> Or send via Secret Santa instead
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {showPaySheet && (
        <PaymentMethodSheet
          selectedId={paymentId}
          onSelect={setPaymentId}
          onClose={() => setShowPaySheet(false)}
        />
      )}

      {showAddrSheet && (
        <DeliveryAddressSheet
          giftees={realGiftees}
          savedAddresses={savedAddresses}
          selectedKey={selectedAddr}
          onSelect={setSelectedAddr}
          onAddressAdded={setSavedAddresses}
          onClose={() => setShowAddrSheet(false)}
        />
      )}
    </div>
  );
}
