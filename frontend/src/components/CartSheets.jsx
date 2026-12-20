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
    <img
      src="/assets/santa-cap.png"
      alt=""
      width={size}
      height={size}
      aria-hidden="true"
      style={{ objectFit: "contain", display: "block", flexShrink: 0 }}
    />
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

const SAVE_AS_OPTIONS = [
  { id: "Home", icon: "lucide:home", color: "#d97706" },
  { id: "Work", icon: "lucide:building-2", color: "#b45309" },
  { id: "Hotel", icon: "lucide:bed-double", color: "#b45309" },
  { id: "Other", icon: "lucide:users", color: "#a16207" },
];

export function DeliveryAddressSheet({
  receiver,
  giftees = [],
  savedAddresses,
  selectedKey,
  onSelect,
  onAddressAdded,
  onClose,
}) {
  const [adding, setAdding] = useState(false);
  const [label, setLabel] = useState("Home");
  const [city, setCity] = useState("Kurukshetra");
  const [editingCity, setEditingCity] = useState(false);
  const [area, setArea] = useState("College Colony");
  const [subArea, setSubArea] = useState("Thanesar");
  const [editingArea, setEditingArea] = useState(false);
  const [line, setLine] = useState("");
  const [forWhom, setForWhom] = useState("myself");
  const [receiverName, setReceiverName] = useState("");
  const [phone, setPhone] = useState("");
  const [formErr, setFormErr] = useState("");

  function handleSaveAddress(e) {
    e.preventDefault();
    if (!line.trim() || !city.trim() || !receiverName.trim() || !phone.trim()) {
      setFormErr("Please fill complete address, receiver's name, and phone number.");
      return;
    }
    const cleanPhone = phone.replace(/^\+91\s*/, "").trim();
    const fullLine = [line.trim(), area.trim(), subArea.trim()].filter(Boolean).join(", ");
    const nextList = saveNewAddress({
      label,
      line: fullLine,
      city: city.trim(),
      pin: "",
      phone: cleanPhone,
      receiverName: receiverName.trim(),
      forWhom,
    });
    if (onAddressAdded) onAddressAdded(nextList);
    onSelect("saved_0");
    onClose();
  }

  if (adding) {
    return (
      <form className="addr-page" onSubmit={handleSaveAddress}>
        <div className="addr-topbar">
          <button
            type="button"
            className="chk-top-circle"
            onClick={() => setAdding(false)}
            aria-label="Back"
          >
            <Icon icon="lucide:arrow-left" width="18" />
          </button>
          <div className="addr-topbar-title">Add address details</div>
        </div>

        <div className="addr-scroll">
          {/* Card 1: Address details */}
          <div className="addr-card">
            <div className="addr-card-heading">Address details</div>

            <div className="addr-box">
              <span className="addr-box-icon">
                <Icon icon="lucide:building-2" width="22" color="#b45309" />
              </span>
              <div className="addr-box-body">
                <div className="addr-box-label">City</div>
                {editingCity ? (
                  <input
                    className="addr-inline-input"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Enter city"
                    autoFocus
                  />
                ) : (
                  <div className="addr-box-value">{city || "Select city"}</div>
                )}
              </div>
              <button
                type="button"
                className="addr-change-btn"
                onClick={() => setEditingCity((v) => !v)}
              >
                {editingCity ? "Done" : "Change"}
              </button>
            </div>

            <div className="addr-box">
              <span className="addr-box-icon">
                <Icon icon="lucide:map-pin" width="22" color="#ca8a04" />
              </span>
              <div className="addr-box-body">
                <div className="addr-box-label">Area, street</div>
                {editingArea ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    <input
                      className="addr-inline-input"
                      value={area}
                      onChange={(e) => setArea(e.target.value)}
                      placeholder="Area / Street"
                      autoFocus
                    />
                    <input
                      className="addr-inline-input"
                      value={subArea}
                      onChange={(e) => setSubArea(e.target.value)}
                      placeholder="Locality / Tehsil (optional)"
                    />
                  </div>
                ) : (
                  <>
                    <div className="addr-box-value">{area || "Enter area"}</div>
                    {subArea && <div className="addr-box-sub">{subArea}</div>}
                  </>
                )}
              </div>
              <button
                type="button"
                className="addr-change-btn"
                onClick={() => setEditingArea((v) => !v)}
              >
                {editingArea ? "Done" : "Change"}
              </button>
            </div>

            <input
              type="text"
              className="addr-text-input"
              placeholder="Enter complete address*"
              value={line}
              onChange={(e) => setLine(e.target.value)}
            />
            <div className="addr-helper">
              Example: Plot No. 112, Shree Vihar Colony, Jagatpura
            </div>
          </div>

          {/* Card 2: Contact details */}
          <div className="addr-card">
            <div className="addr-card-heading">Contact details</div>

            <div className="addr-radio-row">
              <button
                type="button"
                className="addr-radio-opt"
                onClick={() => setForWhom("myself")}
              >
                <span className={`addr-radio-dot${forWhom === "myself" ? " checked" : ""}`} />
                <span>Myself</span>
              </button>
              <button
                type="button"
                className="addr-radio-opt"
                onClick={() => setForWhom("someone")}
              >
                <span className={`addr-radio-dot${forWhom === "someone" ? " checked" : ""}`} />
                <span>Someone else</span>
              </button>
            </div>

            <input
              type="text"
              className="addr-text-input"
              placeholder="Receiver's name*"
              value={receiverName}
              onChange={(e) => setReceiverName(e.target.value)}
            />

            <div className="addr-phone-field">
              <span className="addr-phone-label">Receiver&apos;s phone number*</span>
              <span className="addr-phone-prefix">+91</span>
              <input
                type="tel"
                placeholder="9876543210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
              <Icon icon="lucide:contact-round" width="19" color="#4b5563" />
            </div>

            <div className="addr-save-label">Save address as</div>
            <div className="addr-save-grid">
              {SAVE_AS_OPTIONS.map((opt) => {
                const active = label === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    className={`addr-save-chip${active ? " active" : ""}`}
                    onClick={() => setLabel(opt.id)}
                  >
                    <Icon icon={opt.icon} width="16" color={opt.color} />
                    <span>{opt.id}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {formErr && <div className="chk-form-err" style={{ padding: "0 4px" }}>{formErr}</div>}
        </div>

        <div className="addr-footer">
          <button type="submit" className="addr-next-btn">
            Next
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="chk-sheet-backdrop" onClick={onClose}>
      <div className="chk-sheet" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="chk-sheet-close" onClick={onClose} aria-label="Close">
          <Icon icon="lucide:x" width="18" />
        </button>
        <h3 className="chk-sheet-title">Select delivery location</h3>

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
              <SantaCapIcon size={60} />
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

        {!receiver &&
          giftees.map((g) => {
            const key = `giftee_${g.groupCode}`;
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
                <span className="chk-addr-cap">
                  <SantaCapIcon size={54} />
                </span>
                <span className="chk-addr-body">
                  <strong>{g.nickname} ({g.groupName || g.groupCode})</strong>
                  <span>{g.city} • Exact street &amp; PIN hidden for privacy</span>
                  <span className="chk-addr-note">
                    Giftee&apos;s address — will be removed in 15 days
                  </span>
                </span>
                <Icon
                  icon={active ? "lucide:check-circle-2" : "lucide:circle"}
                  width="20"
                  color={active ? "#15803d" : "#9ca3af"}
                />
              </button>
            );
          })}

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
