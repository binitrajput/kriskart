import { useState } from "react";
import { Icon } from "@iconify/react";
import { apiFetch } from "../api";

/**
 * Checkout screen: Order summary + Hidden-Address Privacy Banner + Confirmation.
 */
export default function Checkout({ session, checkoutData, onBackShop, onBackLobby }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [order, setOrder] = useState(null);

  const { cartItems, total, budget, receiver, products } = checkoutData;
  const saved = Math.max(0, budget - total);
  const overBy = Math.max(0, total - budget);

  async function handlePlaceOrder() {
    setError("");
    setBusy(true);
    try {
      const res = await apiFetch("/checkout", {
        method: "POST",
        session,
        body: { items: cartItems },
      });
      setOrder(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (order) {
    return (
      <div className="candy-card reveal-box">
        <div style={{ display: "inline-flex", justifyContent: "center", marginBottom: 8 }}>
          <Icon icon="lucide:check-circle-2" width="44" color="#15803d" />
        </div>
        <h2>Secret Santa Order Placed!</h2>
        <p style={{ fontSize: "1.05rem", fontWeight: 700, color: "var(--green-dark)", display: "inline-flex", alignItems: "center", gap: 6 }}>
          Delivering to {order.deliveringTo} <Icon icon="lucide:lock" width="16" />
        </p>
        <p className="muted">Address hidden for privacy — your gift is on the way!</p>
        <div className="pill-row" style={{ justifyContent: "center", margin: "14px 0" }}>
          <span className="tag tag-ok">Paid: ₹{order.total}</span>
          {order.overBudget > 0 ? (
            <span className="tag tag-admin">₹{order.overBudget} above budget</span>
          ) : (
            <span className="tag tag-wait">Saved: ₹{order.saved}</span>
          )}
        </div>
        <button className="btn btn-green" onClick={onBackLobby} type="button">
          ← Back to Group Lobby
        </button>
      </div>
    );
  }

  return (
    <div className="candy-card">
      <h2 style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <Icon icon="lucide:lock" width="20" /> Hidden-Address Checkout
      </h2>
      {error && <div className="alert-err">{error}</div>}

      <div className="alert-info" style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
        <span>Delivering to <strong>{receiver.nickname}, {receiver.city} (verified)</strong></span>
        <Icon icon="lucide:lock" width="15" />
        <span>Address hidden for privacy</span>
      </div>

      <div style={{ margin: "12px 0" }}>
        {cartItems.map(({ productId, qty }) => {
          const p = products[productId];
          if (!p) return null;
          return (
            <div className="member-row" key={productId}>
              <span>{p.emoji} {p.name} × {qty}</span>
              <strong>₹{p.price * qty}</strong>
            </div>
          );
        })}
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 800, fontSize: "1.05rem", marginTop: 10 }}>
        <span>Total: ₹{total}</span>
        {overBy > 0 ? (
          <span style={{ color: "var(--red-festive)" }}>₹{overBy} above budget</span>
        ) : (
          <span style={{ color: "var(--green-mid)" }}>You saved ₹{saved}</span>
        )}
      </div>

      <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
        <button className="btn btn-green" onClick={onBackShop} disabled={busy} type="button">
          ← Back to Shop
        </button>
        <button className="btn btn-red" style={{ flex: 1 }} onClick={handlePlaceOrder} disabled={busy} type="button">
          {busy ? "Placing Order..." : "Place Secret Santa Order"}
        </button>
      </div>
    </div>
  );
}
