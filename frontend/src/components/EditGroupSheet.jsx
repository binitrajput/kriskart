import { useState } from "react";

const BUDGET_OPTIONS = ["No limit", "Under ₹500", "Under ₹2,000", "Under ₹5,000"];
const QUICK_PLACES = ["Direct Home Delivery", "At College", "At Office", "Hostel Common Room"];
const QUICK_NOTES = [
  "Let the gifting begin!",
  "Good vibes and great gifts only!",
  "Less guessing, more gifting!",
];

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
 * Group name, Exchange time, simple Exchange place text + quick chips,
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
            <input
              className="gd-input"
              style={{ paddingRight: 14 }}
              value={exchangePlace}
              onChange={(e) => setExchangePlace(e.target.value)}
              placeholder="e.g. At College, At Office, Hostel Room"
              maxLength={80}
            />
            <div className="pill-row" style={{ marginTop: 8 }}>
              {QUICK_PLACES.map((pl) => (
                <button
                  key={pl}
                  type="button"
                  className={`pref-chip ${exchangePlace === pl ? "active" : ""}`}
                  onClick={() => setExchangePlace(pl)}
                >
                  {pl}
                </button>
              ))}
            </div>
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
      </div>
    </div>
  );
}
