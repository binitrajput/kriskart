import { useEffect, useState } from "react";
import { Icon } from "@iconify/react";
import { apiFetch, clearSantaCart, loadSantaCart, saveSantaCart } from "../api";
import { getProductImage } from "../productImages";
import {
  DeliveryAddressSheet,
  loadSavedAddresses,
  PAYMENT_METHODS,
  PaymentMethodSheet,
  SantaCapIcon,
} from "./CartSheets";

/**
 * Clean white Secret Santa Checkout screen:
 * - Product listing with studio photos & qty stepper
 * - Receiver privacy banner & delivery address selector (with red Santa cap icon)
 * - Split bottom bar: Pay using Google Pay UPI (default, opens picker) + Place Order
 */
export default function Checkout({ session, checkoutData, onBackShop, onBackLobby }) {
  const [items, setItems] = useState(() => {
    if (checkoutData?.cartItems?.length) return checkoutData.cartItems;
    const saved = loadSantaCart(session.groupCode, session.memberId);
    return Object.entries(saved)
      .filter(([, q]) => q > 0)
      .map(([productId, qty]) => ({ productId, qty }));
  });
  const [budget, setBudget] = useState(checkoutData?.budget || 0);
  const [receiver, setReceiver] = useState(checkoutData?.receiver || null);
  const [products, setProducts] = useState(checkoutData?.products || {});
  const [hydrating, setHydrating] = useState(!checkoutData?.receiver || !checkoutData?.products);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [order, setOrder] = useState(null);
  const [paymentId, setPaymentId] = useState("gpay");
  const [showPaySheet, setShowPaySheet] = useState(false);
  const [showAddrSheet, setShowAddrSheet] = useState(false);
  const [selectedAddr, setSelectedAddr] = useState("giftee");
  const [savedAddresses, setSavedAddresses] = useState(() => loadSavedAddresses());

  // Re-hydrate cleanly if user refreshes directly on #/checkout
  useEffect(() => {
    if (receiver && Object.keys(products).length > 0) {
      setHydrating(false);
      return;
    }
    setHydrating(true);
    Promise.all([
      apiFetch("/my-assignment", { session }),
      apiFetch("/products", { session }),
    ])
      .then(([a, p]) => {
        setBudget(a.yourBudget || 0);
        setReceiver(a.receiver || null);
        setProducts(Object.fromEntries((p.products || []).map((x) => [x.id, x])));
      })
      .catch((err) => setError(err.message))
      .finally(() => setHydrating(false));
  }, [session.groupCode, session.memberId]);

  if (hydrating) return <div className="chk-page" style={{ padding: 24 }}>Loading checkout...</div>;
  if (!receiver) return <div className="chk-page" style={{ padding: 24 }}><div className="alert-err">{error || "Could not load receiver."}</div></div>;

  const total = items.reduce(
    (sum, it) => sum + (products[it.productId]?.price || 0) * it.qty,
    0
  );
  const totalUnits = items.reduce((s, it) => s + it.qty, 0);
  const saved = Math.max(0, budget - total);
  const overBy = Math.max(0, total - budget);
  const currentPay = PAYMENT_METHODS.find((m) => m.id === paymentId) || PAYMENT_METHODS[0];
  const chosenSaved =
    selectedAddr.startsWith("saved_")
      ? savedAddresses[Number(selectedAddr.replace("saved_", ""))]
      : null;

  function updateQty(productId, delta) {
    setItems((prev) => {
      const nextList = prev
        .map((it) => (it.productId === productId ? { ...it, qty: it.qty + delta } : it))
        .filter((it) => it.qty > 0);
      const nextMap = Object.fromEntries(nextList.map((it) => [it.productId, it.qty]));
      saveSantaCart(session.groupCode, session.memberId, nextMap);
      apiFetch("/cart", { method: "PUT", session, body: { items: nextList } }).catch(() => {});
      return nextList;
    });
  }

  async function handlePlaceOrder() {
    if (items.length === 0) return;
    setError("");
    setBusy(true);
    try {
      const res = await apiFetch("/checkout", {
        method: "POST",
        session,
        body: { items },
      });
      clearSantaCart(session.groupCode, session.memberId);
      setOrder(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (order) {
    return (
      <div className="chk-page chk-success-wrap">
        <div className="chk-success-card">
          <div style={{ display: "inline-flex", justifyContent: "center", marginBottom: 10 }}>
            <Icon icon="lucide:check-circle-2" width="52" color="#15803d" />
          </div>
          <h2>Secret Santa Order Placed!</h2>
          <p className="chk-success-sub">
            Delivering to <strong>{order.deliveringTo}</strong>{" "}
            <Icon icon="lucide:lock" width="15" />
          </p>
          <p style={{ color: "#6b7280", fontSize: "0.9rem", margin: "4px 0 14px" }}>
            Paid via <strong>{currentPay.label}</strong> • Address kept private
          </p>
          <div className="pill-row" style={{ justifyContent: "center", marginBottom: 16 }}>
            <span className="tag tag-ok">Paid: ₹{order.total}</span>
            {order.overBudget > 0 ? (
              <span className="tag tag-admin">₹{order.overBudget} above budget</span>
            ) : (
              <span className="tag tag-wait">Saved: ₹{order.saved}</span>
            )}
          </div>
          <button className="btn btn-green btn-full" onClick={onBackLobby} type="button">
            ← Back to Group Lobby
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="chk-page">
      {/* White Top Header */}
      <div className="chk-topbar">
        <button className="chk-top-circle" onClick={onBackShop} type="button" title="Back">
          <Icon icon="lucide:arrow-left" width="18" />
        </button>
        <div className="chk-top-title">Checkout</div>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="chk-top-circle" onClick={onBackShop} type="button" title="Search">
            <Icon icon="lucide:search" width="16" />
          </button>
          <button
            className="chk-top-share"
            onClick={() => navigator.clipboard?.writeText(`Shopping for ${receiver.nickname} on KrisKart`).catch(() => {})}
            type="button"
          >
            <Icon icon="lucide:share-2" width="14" /> Share
          </button>
        </div>
      </div>

      <div className="chk-content chk-desktop-grid">
        <div className="chk-col-main">
        {error && <div className="alert-err">{error}</div>}

        {/* Receiver Strip */}
        <div className="chk-card chk-receiver-strip">
          <span>
            Order for <strong>{receiver.nickname}</strong> ({receiver.city})
          </span>
          <span className="chk-verified-badge">
            <Icon icon="lucide:shield-check" width="14" /> Hidden
          </span>
        </div>

        {/* Delivery Shipment Card */}
        <div className="chk-card">
          <div className="chk-ship-head">
            <span className="chk-ship-clock">
              <Icon icon="lucide:clock" width="18" color="#15803d" />
            </span>
            <div>
              <div className="chk-ship-title">Delivery in 2–3 days</div>
              <div className="chk-ship-sub">
                Shipment of {totalUnits} item{totalUnits !== 1 ? "s" : ""}
              </div>
            </div>
          </div>

          <div className="chk-privacy-box">
            <div className="chk-privacy-title">Secret Santa private delivery</div>
            <div className="chk-privacy-sub">
              Address &amp; phone stay masked even after checkout.
            </div>
          </div>

          {items.length === 0 ? (
            <div style={{ padding: "18px 0", textAlign: "center", color: "#6b7280" }}>
              Your cart is empty.
              <div style={{ marginTop: 8 }}>
                <button className="btn btn-green" onClick={onBackShop} type="button">
                  Browse gifts
                </button>
              </div>
            </div>
          ) : (
            <div className="chk-items-list">
              {items.map(({ productId, qty }) => {
                const p = products[productId];
                if (!p) return null;
                const mrp = Math.round(p.price * 1.45);
                return (
                  <div className="chk-item-row" key={productId}>
                    <div className="chk-item-img-wrap">
                      <img
                        src={getProductImage(p.category, productId)}
                        alt={p.name}
                        className="chk-item-img"
                        style={productId === "p21" ? { objectPosition: "center top" } : undefined}
                      />
                    </div>
                    <div className="chk-item-info">
                      <div className="chk-item-name">{p.name}</div>
                      <div className="chk-item-meta">1 unit • {p.category}</div>
                    </div>
                    <div className="chk-item-right">
                      <div className="chk-qty-stepper">
                        <button type="button" onClick={() => updateQty(productId, -1)}>-</button>
                        <span>{qty}</span>
                        <button type="button" onClick={() => updateQty(productId, 1)}>+</button>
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
          )}
        </div>

        </div>

        <div className="chk-col-side">
        {/* Bill Summary */}
        <div className="chk-card">
          <div className="chk-bill-title">Bill details</div>
          <div className="chk-bill-row">
            <span>Items total</span>
            <span>₹{total}</span>
          </div>
          <div className="chk-bill-row">
            <span>Gift wrap &amp; delivery</span>
            <span style={{ color: "#15803d", fontWeight: 700 }}>FREE</span>
          </div>
          <div className="chk-bill-row">
            <span>Your gift budget</span>
            <span>₹{budget}</span>
          </div>
          <div className="chk-bill-divider" />
          <div className="chk-bill-row chk-bill-grand">
            <span>Grand total</span>
            <span>₹{total}</span>
          </div>
          {overBy > 0 ? (
            <div className="chk-budget-note over">
              ₹{overBy} above budget — still allowed to checkout!
            </div>
          ) : (
            <div className="chk-budget-note ok">
              You saved ₹{saved} within your budget!
            </div>
          )}
        </div>

      {/* Sticky White Bottom Checkout Bar (docks right column on desktop) */}
      <div className="chk-bottom-bar">
        <button
          type="button"
          className="chk-addr-bar"
          onClick={() => setShowAddrSheet(true)}
        >
          <span className="chk-addr-bar-icon">
            {chosenSaved ? (
              <Icon icon="lucide:home" width="20" color="#b45309" />
            ) : (
              <SantaCapIcon size={32} />
            )}
          </span>
          <span className="chk-addr-bar-text">
            <strong>
              Delivering to {chosenSaved ? chosenSaved.label || "Home" : receiver.nickname}
            </strong>
            <span>
              {chosenSaved
                ? chosenSaved.line || chosenSaved.city
                : `${receiver.city} • Giftee's hidden address`}
            </span>
          </span>
          <span className="chk-change-link">Change</span>
        </button>

        <div className="chk-pay-cta-row">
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
            disabled={busy || items.length === 0}
            onClick={handlePlaceOrder}
          >
            {busy ? "Placing..." : `Place Order • ₹${total}`}
          </button>
        </div>
        </div>
        </div>
      </div>

      {showPaySheet && (
        <PaymentMethodSheet
          selectedId={paymentId}
          onSelect={setPaymentId}
          onClose={() => setShowPaySheet(false)}
        />
      )}

      {showAddrSheet && (
        <DeliveryAddressSheet
          receiver={receiver}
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
