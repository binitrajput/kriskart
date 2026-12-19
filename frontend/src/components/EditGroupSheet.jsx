import { useState } from "react";

const BUDGET_OPTIONS = ["No limit", "Under ₹500", "Under ₹2,000", "Under ₹5,000"];
const QUICK_NOTES = [
  "Let the gifting begin!",
  "Good vibes and great gifts only!",
  "Less guessing, more gifting!",
];
const ADDR_KEY = "kriskart_addresses";

function loadSavedAddresses() {
  try {
    const raw = JSON.parse(localStorage.getItem(ADDR_KEY) || "[]");
    if (raw.length > 0) return raw;
  } catch {}
  return [
    {
      id: "home-1",
      label: "Home",
      line: "Om Prakash Nivas, College Colony",
      city: "Mumbai",
      pin: "400001",
      phone: "9876543210",
    },
  ];
}

export function loadGroupMeta(groupCode, fallbackName = "", fallbackTime = "24 Dec, 11:00 AM") {
  try {
    const saved = JSON.parse(localStorage.getItem(`kriskart_group_meta_${groupCode}`) || "null");
    if (saved) return saved;
  } catch {}
  return {
    name: fallbackName,
    exchangeTime: fallbackTime,
    budgetLabel: "",
    exchangePlace: "",
    note: "",
  };
}

export function saveGroupMeta(groupCode, meta) {
  localStorage.setItem(`kriskart_group_meta_${groupCode}`, JSON.stringify(meta));
}

/**
 * Dark-green "Edit Group Details" bottom sheet:
 * Group name, Exchange time, Place for gift exchange (opens saved Address Picker),
 * Gift budget pills, and Note for everyone.
 */
export default function EditGroupSheet({ groupCode, initialMeta, onClose, onSave }) {
  const [name, setName] = useState(initialMeta.name || "");
  const [exchangeTime, setExchangeTime] = useState(initialMeta.exchangeTime || "24 Dec, 11:00 AM");
  const [editingTime, setEditingTime] = useState(false);

  const [budgetLabel, setBudgetLabel] = useState(initialMeta.budgetLabel || "");
  const [showCustomBudget, setShowCustomBudget] = useState(false);
  const [customBudget, setCustomBudget] = useState("");

  const [exchangePlace, setExchangePlace] = useState(initialMeta.exchangePlace || "");
  const [note, setNote] = useState(initialMeta.note || "");

  const [addresses, setAddresses] = useState(() => loadSavedAddresses());
  const [showAddrPicker, setShowAddrPicker] = useState(false);
  const [showNewAddr, setShowNewAddr] = useState(false);
  const [addrLabel, setAddrLabel] = useState("Office");
  const [addrLine, setAddrLine] = useState("");
  const [addrCity, setAddrCity] = useState("");
  const [addrPin, setAddrPin] = useState("");
  const [addrPhone, setAddrPhone] = useState("");

  function handleSaveNewAddress(e) {
    e.preventDefault();
    const created = {
      id: `addr-${Date.now()}`,
      label: addrLabel.trim() || "Place",
      line: addrLine.trim(),
      city: addrCity.trim(),
      pin: addrPin.trim(),
      phone: addrPhone.trim(),
    };
    const next = [created, ...addresses];
    setAddresses(next);
    localStorage.setItem(ADDR_KEY, JSON.stringify(next));
    setExchangePlace(`${created.label} - ${created.line}, ${created.city}`);
    setShowNewAddr(false);
    setShowAddrPicker(false);
    setAddrLine("");
    setAddrCity("");
    setAddrPin("");
    setAddrPhone("");
  }

  function handleSubmit(e) {
    e.preventDefault();
    const finalBudget =
      showCustomBudget && customBudget.trim()
        ? `Under ₹${customBudget.trim()}`
        : budgetLabel;
    const meta = {
      name: name.trim() || initialMeta.name,
      exchangeTime: exchangeTime.trim() || "24 Dec, 11:00 AM",
      budgetLabel: finalBudget,
      exchangePlace: exchangePlace.trim(),
      note: note.trim(),
    };
    saveGroupMeta(groupCode, meta);
    onSave(meta);
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="prefs-sheet" onClick={(e) => e.stopPropagation()}>
        <button className="sheet-close" onClick={onClose} type="button" title="Close">
          ✕
        </button>

        <form onSubmit={handleSubmit}>
          <div className="gd-field">
            <div className="gd-label">Name your group</div>
            <div className="gd-input-wrap">
              <input
                className="gd-input"
                value={name}
                onChange={(e) => setName(e.target.value.slice(0, 50))}
                maxLength={50}
                required
              />
              <span className="gd-counter">{name.length}/50</span>
            </div>
          </div>

          <div className="gd-field">
            <div className="gd-label">Exchange date and time</div>
            {editingTime ? (
              <input
                className="gd-input"
                style={{ maxWidth: 240, borderRadius: 999 }}
                value={exchangeTime}
                onChange={(e) => setExchangeTime(e.target.value)}
                onBlur={() => setEditingTime(false)}
                autoFocus
              />
            ) : (
              <button
                type="button"
                className="gd-date-pill"
                onClick={() => setEditingTime(true)}
              >
                {exchangeTime} ✎
              </button>
            )}
          </div>

          <div className="gd-field">
            <div className="gd-label">
              Place for gift exchange <span className="gd-opt">(Optional)</span>
            </div>
            <button
              type="button"
              className="addr-selector-btn"
              onClick={() => setShowAddrPicker(true)}
            >
              <span>📍 {exchangePlace || "Select address"}</span>
              <span>▾</span>
            </button>
          </div>

          <div className="gd-field">
            <div className="gd-label">
              Gift budget <span className="gd-opt">(Optional)</span>
            </div>
            <div className="pill-row">
              {BUDGET_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  className={`pref-chip ${!showCustomBudget && budgetLabel === opt ? "active" : ""}`}
                  onClick={() => {
                    setShowCustomBudget(false);
                    setBudgetLabel(opt);
                  }}
                >
                  {opt}
                </button>
              ))}
              <button
                type="button"
                className={`pref-chip ${showCustomBudget ? "active" : ""}`}
                onClick={() => setShowCustomBudget((v) => !v)}
              >
                + Custom
              </button>
            </div>
            {showCustomBudget && (
              <input
                className="gd-input"
                type="number"
                min="100"
                max="100000"
                value={customBudget}
                onChange={(e) => setCustomBudget(e.target.value)}
                placeholder="Enter budget in ₹ (e.g. 1500)"
              />
            )}
          </div>

          <div className="gd-field">
            <div className="gd-label">
              A note for everyone <span className="gd-opt">(Optional)</span>
            </div>
            <textarea
              className="gd-input"
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="We'll exchange gifts at the office."
              style={{ width: "100%", resize: "none", fontFamily: "inherit" }}
            />
            <div className="pill-row" style={{ marginTop: 8 }}>
              {QUICK_NOTES.map((qn) => (
                <button
                  key={qn}
                  type="button"
                  className="pref-chip"
                  onClick={() => setNote(qn)}
                >
                  + {qn}
                </button>
              ))}
            </div>
          </div>

          <button className="btn btn-santa-primary btn-full" type="submit">
            Save changes
          </button>
        </form>

        {showAddrPicker && (
          <div className="modal-backdrop" onClick={() => setShowAddrPicker(false)}>
            <div className="addr-sheet" onClick={(e) => e.stopPropagation()}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <h3 style={{ margin: 0, color: "#111827" }}>Select exchange place</h3>
                <button
                  type="button"
                  onClick={() => setShowAddrPicker(false)}
                  style={{ background: "none", border: "none", fontSize: "1.2rem", cursor: "pointer" }}
                >
                  ✕
                </button>
              </div>

              <button
                type="button"
                className="addr-add-row"
                onClick={() => setShowNewAddr((v) => !v)}
              >
                <span>+ Add new address</span>
                <span>&gt;</span>
              </button>

              {showNewAddr && (
                <form onSubmit={handleSaveNewAddress} style={{ marginBottom: 14, padding: 12, background: "#f9fafb", borderRadius: 12 }}>
                  <div className="grid-2">
                    <input value={addrLabel} onChange={(e) => setAddrLabel(e.target.value)} placeholder="Label (Office / Home)" required />
                    <input value={addrPhone} onChange={(e) => setAddrPhone(e.target.value)} placeholder="Phone number" />
                  </div>
                  <input style={{ marginTop: 8 }} value={addrLine} onChange={(e) => setAddrLine(e.target.value)} placeholder="Building / Hostel, Street" required />
                  <div className="grid-2" style={{ marginTop: 8 }}>
                    <input value={addrCity} onChange={(e) => setAddrCity(e.target.value)} placeholder="City (e.g. Mumbai)" required />
                    <input value={addrPin} onChange={(e) => setAddrPin(e.target.value)} placeholder="PIN Code" />
                  </div>
                  <button className="btn btn-green btn-full" style={{ marginTop: 10 }} type="submit">
                    Save Address
                  </button>
                </form>
              )}

              <div className="muted" style={{ marginBottom: 8 }}>Your saved addresses</div>
              {addresses.map((a) => {
                const formatted = `${a.label} - ${a.line}, ${a.city}`;
                return (
                  <button
                    key={a.id}
                    type="button"
                    className={`saved-addr-card ${exchangePlace === formatted ? "selected" : ""}`}
                    onClick={() => {
                      setExchangePlace(formatted);
                      setShowAddrPicker(false);
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span>📍</span>
                      <strong>{a.label}</strong>
                    </div>
                    <div className="muted" style={{ marginTop: 4 }}>
                      {a.line}, {a.city} {a.pin ? `- ${a.pin}` : ""}
                    </div>
                    {a.phone && (
                      <div style={{ fontSize: "0.82rem", color: "#374151", marginTop: 2 }}>
                        Phone number: <strong>{a.phone}</strong>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
