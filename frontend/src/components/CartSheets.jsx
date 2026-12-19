import { Icon } from "@iconify/react";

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
  onClose,
}) {
  return (
    <div className="chk-sheet-backdrop" onClick={onClose}>
      <div className="chk-sheet" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="chk-sheet-close" onClick={onClose} aria-label="Close">
          <Icon icon="lucide:x" width="18" />
        </button>
        <h3 className="chk-sheet-title">Select delivery location</h3>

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
              key={key}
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
                <span>{addr.line || addr.full || addr.city}</span>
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

export function loadSavedAddresses() {
  try {
    const raw = JSON.parse(localStorage.getItem("kriskart_addresses") || "[]");
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}
