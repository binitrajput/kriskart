import { useState } from "react";
import { Icon } from "@iconify/react";
import { apiFetch } from "../api";

const FAVOURITE_CHIPS = [
  { label: "Winter Wear", icon: "lucide:shirt", need: "winter jacket", like: "winter" },
  { label: "Tech & Gadgets", icon: "lucide:headphones", need: "speaker", like: "music" },
  { label: "Books & Games", icon: "lucide:book-open", need: "book", like: "reading" },
  { label: "Home Decor", icon: "lucide:flame", need: "candle", like: "cozy" },
  { label: "Cricket & Sports", icon: "lucide:trophy", need: "bat", like: "cricket" },
  { label: "Fashion & Beauty", icon: "lucide:sparkles", need: "skincare", like: "selfcare" },
];

const QUICK_NOTES = [
  "Gift me anything that makes my desk look cute",
  "There's no such thing as too much chocolate",
  "No hints. I believe in you!",
];

const BUDGET_PRESETS = [500, 1000, 2000, 3000, 5000];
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

/**
 * Dark-green "Your preferences" modal + white "Select delivery location" picker
 * with saved addresses (including phone number) and "+ Add new address".
 */
export function loadMyPrefsPreview(groupCode, memberId) {
  try {
    return JSON.parse(localStorage.getItem(`kriskart_prefs_${groupCode}_${memberId}`) || "null");
  } catch {
    return null;
  }
}

export default function PreferencesSheet({ session, profile, onClose, onSaved }) {
  const existing = loadMyPrefsPreview(session.groupCode, session.memberId);
  const presetLikes = FAVOURITE_CHIPS.filter((chip) => existing?.favLabels?.includes(chip.label)).map(
    (chip) => chip.like
  );
  const initialFavorites = (profile?.likes || []).filter(
    (like) =>
      !presetLikes.includes(like) &&
      like.trim().toLowerCase() !== (existing?.note || "").trim().toLowerCase()
  );
  const [selectedChips, setSelectedChips] = useState(existing?.favLabels || []);
  const [customNeed, setCustomNeed] = useState(existing?.customNeed || (profile?.needs || []).join(", "));
  const [showCustom, setShowCustom] = useState(Boolean(existing?.customNeed || profile?.needs?.length));
  const [budget, setBudget] = useState(existing?.budget || profile?.budget || 3000);
  const [note, setNote] = useState(existing?.note || "");
  const [favoriteText, setFavoriteText] = useState(initialFavorites.join(", "));

  const [addresses, setAddresses] = useState(() => {
    const saved = loadSavedAddresses();
    return profile?.address?.city
      ? [{ id: "profile-current", label: "Current address", ...profile.address }, ...saved]
      : saved;
  });
  const [selectedAddrId, setSelectedAddrId] = useState(() =>
    profile?.address?.city ? "profile-current" : loadSavedAddresses()[0]?.id || ""
  );
  const [showAddrPicker, setShowAddrPicker] = useState(false);
  const [showNewAddr, setShowNewAddr] = useState(false);

  // New address form
  const [addrLabel, setAddrLabel] = useState("Hostel");
  const [addrLine, setAddrLine] = useState("");
  const [addrCity, setAddrCity] = useState("");
  const [addrPin, setAddrPin] = useState("");
  const [addrPhone, setAddrPhone] = useState("");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const selectedAddr = addresses.find((a) => a.id === selectedAddrId) || addresses[0];

  function toggleChip(label) {
    setSelectedChips((prev) =>
      prev.includes(label) ? prev.filter((x) => x !== label) : [...prev, label]
    );
  }

  function handleSaveNewAddress(e) {
    e.preventDefault();
    const created = {
      id: `addr-${Date.now()}`,
      label: addrLabel.trim() || "Home",
      line: addrLine.trim(),
      city: addrCity.trim(),
      pin: addrPin.trim(),
      phone: addrPhone.trim(),
    };
    const next = [created, ...addresses];
    setAddresses(next);
    localStorage.setItem(ADDR_KEY, JSON.stringify(next));
    setSelectedAddrId(created.id);
    setShowNewAddr(false);
    setShowAddrPicker(false);
    setAddrLine("");
    setAddrCity("");
    setAddrPin("");
    setAddrPhone("");
  }

  async function handleSavePreferences(e) {
    e.preventDefault();
    if (!selectedAddr?.city) {
      setError("Please select or add a delivery address with city.");
      return;
    }
    setError("");
    setBusy(true);

    const picked = FAVOURITE_CHIPS.filter((c) => selectedChips.includes(c.label));
    const needs = [...picked.map((c) => c.need)];
    if (customNeed.trim()) {
      needs.push(...customNeed.split(",").map((s) => s.trim()).filter(Boolean));
    }
    const favorites = [
      ...picked.map((c) => c.like),
      ...favoriteText.split(",").map((s) => s.trim()).filter(Boolean),
    ].filter((like) => like.trim().toLowerCase() !== note.trim().toLowerCase());
    const likes = [...favorites];
    if (note.trim()) likes.push(note.trim().slice(0, 40));

    try {
      await apiFetch("/profile", {
        method: "PUT",
        session,
        body: {
          budget: Number(budget),
          needs,
          likes,
          address: {
            line: selectedAddr.line,
            city: selectedAddr.city,
            pin: selectedAddr.pin,
          },
          phone: selectedAddr.phone || "",
        },
      });
      const preview = {
        favLabels: selectedChips,
        customNeed: customNeed.trim(),
        needs,
        likes,
        favorites,
        address: {
          line: selectedAddr.line,
          city: selectedAddr.city,
          pin: selectedAddr.pin,
        },
        budget: Number(budget),
        note: note.trim(),
        addressPreview: `${selectedAddr.label} - ${selectedAddr.line}, ${selectedAddr.city}`,
      };
      localStorage.setItem(
        `kriskart_prefs_${session.groupCode}_${session.memberId}`,
        JSON.stringify(preview)
      );
      onSaved(preview);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="prefs-sheet" onClick={(e) => e.stopPropagation()}>
        <button className="sheet-close" onClick={onClose} type="button" title="Close">
          ✕
        </button>

        <div style={{ textAlign: "center", marginBottom: 14 }}>
          <div style={{ display: "inline-flex", width: 48, height: 48, borderRadius: "50%", background: "#991b1b", alignItems: "center", justifyContent: "center", border: "2px solid var(--gold)", marginBottom: 6 }}>
            <Icon icon="lucide:gift" width="24" color="#fef3c7" />
          </div>
          <h2 style={{ color: "#fef3c7", fontFamily: "Georgia, serif", margin: "4px 0" }}>
            Your preferences
          </h2>
          <div className="muted" style={{ color: "#d1d5db" }}>Help your Santa pick a gift</div>
        </div>

        {error && <div className="alert-err">{error}</div>}

        <form onSubmit={handleSavePreferences}>
          <div className="gd-label">Pick your favourites</div>
          <div className="pill-row">
            {FAVOURITE_CHIPS.map((c) => {
              const active = selectedChips.includes(c.label);
              return (
                <button
                  key={c.label}
                  type="button"
                  className={`pref-chip ${active ? "active" : ""}`}
                  onClick={() => toggleChip(c.label)}
                >
                  <Icon icon={c.icon} width="15" /> {c.label}
                </button>
              );
            })}
            <button
              type="button"
              className={`pref-chip ${showCustom ? "active" : ""}`}
              onClick={() => setShowCustom((v) => !v)}
            >
              + Custom
            </button>
          </div>

          {showCustom && (
            <input
              className="gd-input"
              style={{ marginBottom: 10 }}
              value={customNeed}
              onChange={(e) => setCustomNeed(e.target.value)}
              placeholder="e.g. mug, cricket bat, diary"
            />
          )}

          <div className="gd-label" style={{ marginTop: 10 }}>Favorites</div>
          <input
            className="gd-input"
            style={{ marginBottom: 10 }}
            value={favoriteText}
            onChange={(e) => setFavoriteText(e.target.value)}
            placeholder="e.g. books, coffee, music"
          />

          <div className="gd-label" style={{ marginTop: 10 }}>Gift budget (₹)</div>
          <div className="pill-row">
            {BUDGET_PRESETS.map((amt) => (
              <button
                key={amt}
                type="button"
                className={`pref-chip ${Number(budget) === amt ? "active" : ""}`}
                onClick={() => setBudget(amt)}
              >
                ₹{amt}
              </button>
            ))}
          </div>

          <div className="gd-label" style={{ marginTop: 10 }}>Add your preferred address</div>
          <button
            type="button"
            className="addr-selector-btn"
            onClick={() => setShowAddrPicker(true)}
          >
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <Icon icon="lucide:map-pin" width="16" style={{ flexShrink: 0 }} />
              {selectedAddr ? `${selectedAddr.label} — ${selectedAddr.line}, ${selectedAddr.city}` : "Select address"}
            </span>
            <span>▾</span>
          </button>
          <div className="gd-hint" style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
            <Icon icon="lucide:lock" width="13" /> Address &amp; phone stay hidden from your Secret Santa
          </div>

          <div className="gd-label" style={{ marginTop: 14 }}>Note to your Santa</div>
          <textarea
            className="gd-input"
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Dear Santa, I'm a total coffee + snacks person..."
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

          <button className="btn btn-santa-primary btn-full" style={{ marginTop: 14 }} disabled={busy} type="submit">
            {busy ? "Saving..." : "Save preferences"}
          </button>
        </form>

        {/* White "Select delivery location" sub-sheet */}
        {showAddrPicker && (
          <div className="modal-backdrop" onClick={() => setShowAddrPicker(false)}>
            <div className="addr-sheet" onClick={(e) => e.stopPropagation()}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <h3 style={{ margin: 0, color: "#111827" }}>Select delivery location</h3>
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
                    <input value={addrLabel} onChange={(e) => setAddrLabel(e.target.value)} placeholder="Label (Home / Hostel)" required />
                    <input value={addrPhone} onChange={(e) => setAddrPhone(e.target.value)} placeholder="Phone number" required />
                  </div>
                  <input style={{ marginTop: 8 }} value={addrLine} onChange={(e) => setAddrLine(e.target.value)} placeholder="House / Hostel, Street" required />
                  <div className="grid-2" style={{ marginTop: 8 }}>
                    <input value={addrCity} onChange={(e) => setAddrCity(e.target.value)} placeholder="City (e.g. Mumbai)" required />
                    <input value={addrPin} onChange={(e) => setAddrPin(e.target.value)} placeholder="PIN Code" required />
                  </div>
                  <button className="btn btn-green btn-full" style={{ marginTop: 10 }} type="submit">
                    Save Address
                  </button>
                </form>
              )}

              <div className="muted" style={{ marginBottom: 8 }}>Your saved addresses</div>
              {addresses.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  className={`saved-addr-card ${selectedAddrId === a.id ? "selected" : ""}`}
                  onClick={() => {
                    setSelectedAddrId(a.id);
                    setShowAddrPicker(false);
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <Icon icon="lucide:home" width="16" />
                    <strong>{a.label}</strong>
                    {selectedAddrId === a.id && <span className="tag tag-ok">Selected</span>}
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
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
