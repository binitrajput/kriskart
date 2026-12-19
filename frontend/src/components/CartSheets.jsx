import { useState } from "react";
import { Icon } from "@iconify/react";

const ADDR_KEY = "kriskart_addresses";

export const DEFAULT_ADDRESSES = [
  {
    id: "home-1",
    label: "Home",
    line: "Om Prakash Nivas, College Colony",
    city: "Mumbai",
    pin: "400001",
    phone: "9876543210",
  },
];

export const PAYMENT_METHODS = [
  { id: "gpay", label: "Google Pay UPI", short: "GPay UPI", icon: "logos:google-pay", sub: "Instant & secure UPI" },
  { id: "paytm", label: "Paytm UPI", short: "Paytm UPI", icon: "simple-icons:paytm", sub: "Pay using Paytm app" },
  { id: "whatsapp", label: "WhatsApp UPI", short: "WhatsApp UPI", icon: "logos:whatsapp-icon", sub: "Fast chat UPI checkout" },
  { id: "phonepe", label: "PhonePe UPI", short: "PhonePe UPI", icon: "simple-icons:phonepe", sub: "Instant PhonePe UPI" },
  { id: "card", label: "Credit / Debit Card", short: "Card", icon: "lucide:credit-card", sub: "Visa, Mastercard, RuPay" },
  { id: "cod", label: "Cash on Delivery", short: "COD", icon: "lucide:banknote", sub: "Pay when gift arrives" },
];

export function SantaCapIcon({ size = 28 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <path
        d="M5 25C6.5 14 14 7 23 8.5C27.2 9.2 30.2 12.6 31.2 17L28.5 18C27.8 14.8 25.5 12.8 22.8 12.4C17.2 11.5 12 16.5 10.5 25H5Z"
        fill="#dc2626"
      />
      <path
        d="M6.5 24C8 14 14.5 8 22.5 9.2C25 9.6 27 11.2 28 13.5L15 24H6.5Z"
        fill="#ef4444"
      />
      <rect x="3" y="23" width="22" height="5.5" rx="2.75" fill="#f9fafb" stroke="#e5e7eb" strokeWidth="1" />
      <circle cx="30" cy="18.5" r="3.4" fill="#f9fafb" stroke="#e5e7eb" strokeWidth="1" />
    </svg>
  );
}

export function loadSavedAddresses() {
  try {
    const raw = JSON.parse(localStorage.getItem(ADDR_KEY) || "[]");
    if (Array.isArray(raw) && raw.length > 0) return raw;
  } catch {}
  return DEFAULT_ADDRESSES;
}

export function saveNewAddress(addr) {
  const current = loadSavedAddresses();
  const next = [{ ...addr, id: `addr-${Date.now()}` }, ...current];
  try {
    localStorage.setItem(ADDR_KEY, JSON.stringify(next));
  } catch {}
  return next;
}

export function PaymentMethodSheet({ selectedId, onSelect, onClose }) {
  return (
    <div className="chk-sheet-backdrop" onClick={onClose}>
      <div className="chk-sheet" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="chk-sheet-close" onClick={onClose} aria-label="Close">
          <Icon icon="lucide:x" width="18" />
        </button>
        <h3 className="chk-sheet-title">Select payment method</h3>
        <div className="chk-sheet-sub">All UPI &amp; card payments are simulated for demo</div>

        <div className="chk-pay-list">
          {PAYMENT_METHODS.map((m) => {
            const active = m.id === selectedId;
            return (
              <button
                key={m.id}
                type="button"
                className={`chk-pay-row${active ? " active" : ""}`}
                onClick={() => {
                  onSelect(m.id);
                  onClose();
                }}
              >
                <span className="chk-pay-icon">
                  <Icon icon={m.icon} width="22" />
                </span>
                <span className="chk-pay-text">
                  <strong>{m.label}</strong>
                  <span>{m.sub}</span>
                </span>
                <span className={`chk-radio${active ? " checked" : ""}`} />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function DeliveryAddressSheet({
  receiver,
  savedAddresses,
  selectedKey,
  onSelect,
  onAddressAdded,
  onClose,
}) {
  const [adding, setAdding] = useState(false);
  const [label, setLabel] = useState("Home");
  const [line, setLine] = useState("");
  const [city, setCity] = useState("");
  const [pin, setPin] = useState("");
  const [phone, setPhone] = useState("");
  const [formErr, setFormErr] = useState("");

  function handleSaveAddress(e) {
    e.preventDefault();
    if (!line.trim() || !city.trim() || !phone.trim()) {
      setFormErr("Please fill address, city, and phone number.");
      return;
    }
    const nextList = saveNewAddress({
      label,
      line: line.trim(),
      city: city.trim(),
      pin: pin.trim(),
      phone: phone.trim(),
    });
    if (onAddressAdded) onAddressAdded(nextList);
    onSelect("saved_0");
    onClose();
  }

  return (
    <div className="chk-sheet-backdrop" onClick={onClose}>
      <div className="chk-sheet" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="chk-sheet-close" onClick={onClose} aria-label="Close">
          <Icon icon="lucide:x" width="18" />
        </button>
        <h3 className="chk-sheet-title">Select delivery location</h3>

        {!adding ? (
          <button
            type="button"
            className="chk-add-addr-btn"
            onClick={() => {
              setFormErr("");
              setAdding(true);
            }}
          >
            <Icon icon="lucide:plus-circle" width="18" color="#15803d" />
            <span>Add new address</span>
            <Icon icon="lucide:chevron-right" width="16" color="#9ca3af" style={{ marginLeft: "auto" }} />
          </button>
        ) : (
          <form className="chk-addr-form" onSubmit={handleSaveAddress}>
            <div className="chk-label-row">
              {["Home", "Work", "Other"].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  className={`chk-label-pill${label === opt ? " active" : ""}`}
                  onClick={() => setLabel(opt)}
                >
                  {opt}
                </button>
              ))}
            </div>
            <input
              type="text"
              placeholder="House / Flat / Street address *"
              value={line}
              onChange={(e) => setLine(e.target.value)}
            />
            <div className="grid-2" style={{ gap: 8 }}>
              <input
                type="text"
                placeholder="City *"
                value={city}
                onChange={(e) => setCity(e.target.value)}
              />
              <input
                type="text"
                placeholder="PIN code"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
              />
            </div>
            <input
              type="tel"
              placeholder="Phone number *"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
            {formErr && <div className="chk-form-err">{formErr}</div>}
            <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
              <button
                type="button"
                className="chk-form-cancel"
                onClick={() => setAdding(false)}
              >
                Cancel
              </button>
              <button type="submit" className="chk-place-btn" style={{ padding: "10px 12px" }}>
                Save &amp; Deliver Here
              </button>
            </div>
          </form>
        )}

        <div className="chk-addr-section-label">Your saved addresses</div>

        {receiver && (
          <button
            type="button"
            className={`chk-addr-card${selectedKey === "giftee" ? " active" : ""}`}
            onClick={() => {
              onSelect("giftee");
              onClose();
            }}
          >
            <span className="chk-addr-cap">
              <SantaCapIcon size={30} />
            </span>
            <span className="chk-addr-body">
              <strong>{receiver.nickname} (Secret Santa Giftee)</strong>
              <span>{receiver.city} • Exact street &amp; PIN hidden for privacy</span>
              <span className="chk-addr-note">
                Giftee&apos;s address — will be removed in 15 days
              </span>
            </span>
            <Icon
              icon={selectedKey === "giftee" ? "lucide:check-circle-2" : "lucide:circle"}
              width="20"
              color={selectedKey === "giftee" ? "#15803d" : "#9ca3af"}
            />
          </button>
        )}

        {(savedAddresses || []).map((addr, idx) => {
          const key = `saved_${idx}`;
          const active = selectedKey === key;
          return (
            <button
              key={addr.id || key}
              type="button"
              className={`chk-addr-card${active ? " active" : ""}`}
              onClick={() => {
                onSelect(key);
                onClose();
              }}
            >
              <span className="chk-addr-home">
                <Icon icon="lucide:home" width="18" color="#b45309" />
              </span>
              <span className="chk-addr-body">
                <strong>{addr.label || "Home"}</strong>
                <span>
                  {addr.line}
                  {addr.city ? `, ${addr.city}` : ""}
                  {addr.pin ? ` - ${addr.pin}` : ""}
                </span>
                {addr.phone && <span className="chk-addr-phone">Phone: {addr.phone}</span>}
              </span>
              <Icon
                icon={active ? "lucide:check-circle-2" : "lucide:circle"}
                width="20"
                color={active ? "#15803d" : "#9ca3af"}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
