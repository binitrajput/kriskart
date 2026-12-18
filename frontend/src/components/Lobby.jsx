import { useEffect, useState } from "react";
import { apiFetch, removeSavedGroup } from "../api";

const BUDGET_PRESETS = [500, 1000, 2000, 3000, 5000];

/**
 * Lobby screen matching Blinkit's dark-green festive layout:
 * Candy-cane card + postage stamp, ornament-avatar members,
 * "Add your preferences" envelope card, Delete group, and Draw confirmation.
 */
export default function Lobby({ session, onGoReveal, onDeleted }) {
  const [group, setGroup] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [showPrefs, setShowPrefs] = useState(false);
  const [showDrawModal, setShowDrawModal] = useState(false);
  const [copied, setCopied] = useState(false);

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

  function handleCopyInvite() {
    const msg = `Join my Secret Santa group "${group?.name}" on KrisKart! Code: ${group?.groupCode}`;
    navigator.clipboard?.writeText(msg).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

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
      setInfo("Preferences saved! Your address stays hidden from your Santa.");
      setShowPrefs(false);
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
      setShowDrawModal(false);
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

  async function handleDeleteGroup() {
    if (!window.confirm(`Delete group "${group.name}"?`)) return;
    setBusy(true);
    try {
      if (group.organizerId === session.memberId) {
        await apiFetch("/group", { method: "DELETE", session });
      }
      removeSavedGroup(group.groupCode);
      onDeleted();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  if (loading) return <div className="card">Loading group lobby...</div>;
  if (!group) return <div className="alert-err">{error || "Group not found"}</div>;

  const isOrganizer = group.organizerId === session.memberId;
  const activeCount = group.members.filter((m) => m.active).length;
  const needMore = Math.max(0, 3 - activeCount);
  const nameById = Object.fromEntries(group.members.map((m) => [m.id, m.nickname]));
  const me = group.members.find((m) => m.id === session.memberId);

  return (
    <div className="hub-wrap" style={{ paddingBottom: 24 }}>
      {error && <div className="alert-err">{error}</div>}
      {info && <div className="alert-info">{info}</div>}

      {/* Candy-Cane Group Card */}
      <div className="candy-card hub-card">
        <div className="hub-card-name">{group.name}</div>
        <div className="hub-card-sub">
          {isOrganizer ? "CREATED BY YOU" : "SECRET SANTA GROUP"} • CODE: {group.groupCode}
        </div>

        <div className="hub-meta-line">
          <span>{session.exchangeTime || "24 Dec, 11:00 AM"}</span>
          <span>•</span>
          <span>{group.members.length} Joined</span>
        </div>

        <div className="hub-dots">◆ &nbsp; ◆ &nbsp; ◆</div>

        <div className="hub-stamp-row">
          <div className="postage-stamp">
            <div className="stamp-top">{group.status === "drawn" ? "STATUS" : "NEED"}</div>
            <div className="stamp-num">{group.status === "drawn" ? "🎁" : needMore}</div>
            <div className="stamp-bot">
              {group.status === "drawn" ? "drawn" : needMore === 0 ? "ready" : "more"}
            </div>
          </div>

          <div style={{ textAlign: "left" }}>
            <div className="hub-stamp-title">
              {group.status === "drawn"
                ? "Be the best Secret Santa"
                : needMore > 0
                ? "Invite more members"
                : "Ready to Match Santas!"}
            </div>
            <div className="muted">
              {group.status === "drawn"
                ? "Tap below to unfold your Secret Santa chit"
                : needMore > 0
                ? "You'll need at least 3 members to play"
                : "Everyone has joined — run the draw"}
            </div>
          </div>
        </div>

        {group.status === "drawn" && (
          <button className="btn btn-santa-primary btn-full" onClick={onGoReveal} type="button">
            🎁 Reveal My Secret Santa Match
          </button>
        )}
      </div>

      {/* Group Members */}
      <div className="lobby-dark-section">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
          <h3 style={{ margin: 0, color: "#fef3c7", fontFamily: "Georgia, serif" }}>
            Group members ({group.members.length})
          </h3>
          <button className="btn btn-outline" onClick={handleCopyInvite} type="button">
            {copied ? "✓ Copied" : "+ Invite"}
          </button>
        </div>

        <div className="lobby-members-box">
          {group.members.map((m) => (
            <div className="lobby-member-row" key={m.id}>
              <div style={{ display: "flex", alignItems: "center" }}>
                <span className="avatar">{m.nickname[0]?.toUpperCase()}</span>
                <div>
                  <strong style={{ color: "#fff" }}>{m.nickname}</strong>
                  {m.id === session.memberId && <span style={{ color: "#a7f3d0" }}> (You)</span>}
                  {m.id === group.organizerId && <span className="tag tag-admin">ADMIN</span>}
                </div>
              </div>
              <span className={`tag ${m.profileComplete ? "tag-ok" : "tag-wait"}`}>
                {!m.active ? "Dropped out" : m.profileComplete ? "✓ Ready" : "Pending"}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Add Preferences Envelope Card */}
      {group.status === "open" && (
        <div style={{ marginBottom: 16 }}>
          <button
            type="button"
            className="envelope-card"
            onClick={() => setShowPrefs((v) => !v)}
          >
            <span style={{ fontSize: "2rem" }}>✉️</span>
            <div style={{ textAlign: "left", flex: 1 }}>
              <div style={{ fontWeight: 700, color: "#fef3c7", fontSize: "1rem" }}>
                {me?.profileComplete ? "Edit your preferences" : "Add your preferences"}
              </div>
              <div style={{ fontSize: "0.82rem", color: "#d1d5db" }}>
                Help your Santa pick the perfect gift for you (address stays hidden)
              </div>
            </div>
            <span style={{ color: "#fde68a", fontWeight: 800 }}>{showPrefs ? "▾" : ">"}</span>
          </button>

          {showPrefs && (
            <form className="card fade-in-up" style={{ marginTop: 10 }} onSubmit={handleSaveProfile}>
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
                Save preferences
              </button>
            </form>
          )}
        </div>
      )}

      {/* Organizer Controls */}
      {isOrganizer && group.status === "open" && (
        <div className="lobby-dark-section">
          <div style={{ color: "#fde68a", fontWeight: 700, marginBottom: 6 }}>
            Optional: Exclude a Pair (couples / siblings)
          </div>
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
            className="btn btn-outline"
            style={{ marginTop: 8 }}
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
            className="btn btn-santa-primary btn-full"
            style={{ marginTop: 14 }}
            type="button"
            disabled={busy || needMore > 0}
            onClick={() => setShowDrawModal(true)}
          >
            🎲 Match Santas
          </button>
        </div>
      )}

      {isOrganizer && group.status === "drawn" && (
        <div className="lobby-dark-section">
          <div style={{ color: "#fde68a", fontWeight: 700, marginBottom: 4 }}>
            🔄 Simulate Late Dropout (Minimal Repair)
          </div>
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

      {/* Delete Group */}
      <button className="delete-group-row" onClick={handleDeleteGroup} disabled={busy} type="button">
        <span>🗑️ Delete group</span>
        <span>&gt;</span>
      </button>

      {/* Bottom Invite CTA */}
      <button className="btn btn-santa-primary btn-full" onClick={handleCopyInvite} type="button">
        {copied ? `✓ Invite Copied (Code: ${group.groupCode})` : "Invite members"}
      </button>

      {/* "Make sure everyone's in!" Confirmation Modal */}
      {showDrawModal && (
        <div className="modal-backdrop" onClick={() => setShowDrawModal(false)}>
          <div className="modal-sheet" style={{ textAlign: "center" }} onClick={(e) => e.stopPropagation()}>
            <div style={{ fontSize: "3rem" }}>🥣✨</div>
            <h2 style={{ color: "#fef3c7", fontFamily: "Georgia, serif", margin: "6px 0" }}>
              Make sure everyone&apos;s in!
            </h2>
            <p style={{ color: "#d1d5db", fontSize: "0.9rem" }}>
              Once names are drawn, no more members can join. ({activeCount} members joined {group.name})
            </p>
            <button
              className="btn btn-santa-primary btn-full"
              onClick={handleDraw}
              disabled={busy}
              type="button"
            >
              {busy ? "Matching Santas..." : "Yes, Match Santas"}
            </button>
            <button
              className="btn-link-gold"
              onClick={() => setShowDrawModal(false)}
              type="button"
            >
              Not Yet
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
