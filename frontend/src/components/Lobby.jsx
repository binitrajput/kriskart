import { useEffect, useState } from "react";
import { apiFetch } from "../api";

const BUDGET_PRESETS = [500, 1000, 2000, 3000, 5000];

/**
 * Lobby screen: Candy-cane group card, profile form, optional exclusions, and Draw button.
 */
export default function Lobby({ session, onGoReveal }) {
  const [group, setGroup] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  // Profile form state
  const [budget, setBudget] = useState(3000);
  const [needsText, setNeedsText] = useState("winter jacket, speaker");
  const [likesText, setLikesText] = useState("music, cricket");
  const [line, setLine] = useState("");
  const [city, setCity] = useState("Mumbai");
  const [pin, setPin] = useState("");
  const [phone, setPhone] = useState("");

  // Organizer exclusions & dropout
  const [pairA, setPairA] = useState("");
  const [pairB, setPairB] = useState("");
  const [dropoutId, setDropoutId] = useState("");

  async function loadGroup() {
    setError("");
    try {
      const data = await apiFetch("/group", { session });
      setGroup(data);
      if (data.members.length >= 2 && !pairA) {
        setPairA(data.members[0].id);
        setPairB(data.members[1].id);
      }
      const activeList = data.members.filter((m) => m.active && m.id !== session.memberId);
      if (activeList.length > 0 && !dropoutId) {
        const shyam = activeList.find((m) => m.nickname === "Shyam");
        setDropoutId((shyam || activeList[0]).id);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadGroup();
  }, [session.memberId, session.groupCode]);

  async function handleSaveProfile(e) {
    e.preventDefault();
    setError("");
    setInfo("");
    setBusy(true);
    try {
      await apiFetch("/profile", {
        method: "PUT",
        session,
        body: {
          budget: Number(budget),
          needs: needsText.split(",").map((s) => s.trim()).filter(Boolean),
          likes: likesText.split(",").map((s) => s.trim()).filter(Boolean),
          address: { line, city, pin },
          phone,
        },
      });
      setInfo("Profile saved! Your address stays hidden from your Santa.");
      await loadGroup();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleAddExclusion() {
    setError("");
    setInfo("");
    setBusy(true);
    try {
      await apiFetch("/exclusions", {
        method: "POST",
        session,
        body: { a: pairA, b: pairB },
      });
      setInfo("Excluded pair added.");
      await loadGroup();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDraw() {
    setError("");
    setBusy(true);
    try {
      await apiFetch("/draw", { method: "POST", session });
      await loadGroup();
      onGoReveal();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDropout() {
    if (!dropoutId) return;
    setError("");
    setInfo("");
    setBusy(true);
    try {
      const res = await apiFetch("/dropout", {
        method: "POST",
        session,
        body: { memberId: dropoutId },
      });
      const droppedName = group.members.find((m) => m.id === dropoutId)?.nickname || "Member";
      setInfo(
        `${droppedName} dropped out -> repaired via "${res.strategy}". Only ${res.changedCount} assignment(s) changed; everyone else's secret stayed untouched!`
      );
      setDropoutId("");
      await loadGroup();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <div className="card">Loading group lobby...</div>;
  if (!group) return <div className="alert-err">{error || "Group not found"}</div>;

  const isOrganizer = group.organizerId === session.memberId;
  const activeCount = group.members.filter((m) => m.active).length;
  const needMore = Math.max(0, 3 - activeCount);
  const nameById = Object.fromEntries(group.members.map((m) => [m.id, m.nickname]));

  return (
    <div>
      {error && <div className="alert-err">{error}</div>}
      {info && <div className="alert-info">{info}</div>}

      <div className="candy-card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div className="muted">GROUP CODE: <strong>{group.groupCode}</strong></div>
            <h2 style={{ margin: "4px 0" }}>{group.name}</h2>
          </div>
          <span className={`tag ${group.status === "drawn" ? "tag-ok" : "tag-wait"}`}>
            {group.status === "drawn" ? "🎁 Drawn" : needMore > 0 ? `NEED ${needMore} more` : "Ready to Draw"}
          </span>
        </div>

        <p className="muted" style={{ marginBottom: 8 }}>
          Share code <strong>{group.groupCode}</strong> with friends (min 3 members to play).
        </p>

        {group.status === "drawn" && (
          <button className="btn btn-red btn-full" onClick={onGoReveal} type="button">
            🎁 Reveal My Secret Santa Match
          </button>
        )}
      </div>

      <div className="card">
        <h3>Group Members ({group.members.length})</h3>
        {group.members.map((m) => (
          <div className="member-row" key={m.id}>
            <div>
              <span className="avatar">{m.nickname[0]?.toUpperCase()}</span>
              <strong>{m.nickname}</strong>
              {m.id === session.memberId && <span className="muted"> (You)</span>}
              {m.id === group.organizerId && <span className="tag tag-admin">ADMIN</span>}
            </div>
            <span className={`tag ${m.profileComplete ? "tag-ok" : "tag-wait"}`}>
              {!m.active ? "Dropped out" : m.profileComplete ? "✓ Profile done" : "Pending"}
            </span>
          </div>
        ))}
      </div>

      {group.status === "open" && (
        <form className="card" onSubmit={handleSaveProfile}>
          <h3>Add Your Preferences &amp; Private Address</h3>
          <label>Gift Budget (₹)</label>
          <div className="pill-row">
            {BUDGET_PRESETS.map((amt) => (
              <button
                key={amt}
                type="button"
                className={`pill ${Number(budget) === amt ? "active" : ""}`}
                onClick={() => setBudget(amt)}
              >
                ₹{amt}
              </button>
            ))}
          </div>
          <input
            type="number"
            min="100"
            max="100000"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            required
          />

          <label>Needs (comma separated)</label>
          <input
            value={needsText}
            onChange={(e) => setNeedsText(e.target.value)}
            placeholder="winter jacket, speaker, mug"
          />

          <label>Likes (comma separated)</label>
          <input
            value={likesText}
            onChange={(e) => setLikesText(e.target.value)}
            placeholder="music, cricket, spiritual"
          />

          <div className="grid-2">
            <div>
              <label>Delivery City (shown at checkout)</label>
              <input value={city} onChange={(e) => setCity(e.target.value)} required />
            </div>
            <div>
              <label>PIN Code (hidden)</label>
              <input value={pin} onChange={(e) => setPin(e.target.value)} placeholder="400001" />
            </div>
          </div>

          <label>Address Line (hidden from your Santa)</label>
          <input
            value={line}
            onChange={(e) => setLine(e.target.value)}
            placeholder="Hostel / Flat no, Street"
          />

          <label>Phone (optional, hidden)</label>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="9876543210" />

          <button className="btn btn-green btn-full" disabled={busy} type="submit">
            Save My Profile
          </button>
        </form>
      )}

      {isOrganizer && group.status === "open" && (
        <div className="card">
          <h3>Organizer Controls</h3>
          <label>Optional: Exclude a Pair (e.g. couples/siblings)</label>
          <div className="grid-2">
            <select value={pairA} onChange={(e) => setPairA(e.target.value)}>
              {group.members.map((m) => (
                <option key={m.id} value={m.id}>{m.nickname}</option>
              ))}
            </select>
            <select value={pairB} onChange={(e) => setPairB(e.target.value)}>
              {group.members.map((m) => (
                <option key={m.id} value={m.id}>{m.nickname}</option>
              ))}
            </select>
          </div>
          <button
            className="btn btn-green"
            style={{ marginTop: 10 }}
            type="button"
            disabled={busy || pairA === pairB}
            onClick={handleAddExclusion}
          >
            + Add Excluded Pair
          </button>

          {group.exclusions.length > 0 && (
            <div className="pill-row" style={{ marginTop: 10 }}>
              {group.exclusions.map(([a, b], idx) => (
                <span className="tag tag-wait" key={idx}>
                  {nameById[a] || a} ✕ {nameById[b] || b}
                </span>
              ))}
            </div>
          )}

          <button
            className="btn btn-red btn-full"
            type="button"
            disabled={busy || needMore > 0}
            onClick={handleDraw}
          >
            🎲 Run Secret Santa Draw
          </button>
        </div>
      )}

      {isOrganizer && group.status === "drawn" && (
        <div className="card">
          <h3>🔄 Simulate Late Dropout (Minimal Repair)</h3>
          <p className="muted">
            If someone leaves after the draw, KrisKart repairs the cycle while changing as few assignments as possible.
          </p>
          <div className="grid-2">
            <select value={dropoutId} onChange={(e) => setDropoutId(e.target.value)}>
              {group.members
                .filter((m) => m.active)
                .map((m) => (
                  <option key={m.id} value={m.id}>{m.nickname}</option>
                ))}
            </select>
            <button
              className="btn btn-red"
              type="button"
              disabled={busy || !dropoutId}
              onClick={handleDropout}
            >
              Remove &amp; Repair Draw
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
