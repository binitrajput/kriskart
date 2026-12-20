import { useEffect, useState } from "react";
import { Icon } from "@iconify/react";
import { apiFetch, getSavedSessions } from "../api";
import CeilingSignboard from "./CeilingSignboard";
import { ParchmentDivider } from "./SantaSignboard";

/**
 * Festive Secret Santa entry screen (shown when clicking "Play" on Storefront).
 * Opens Create Group, Join with Code, Demo Seed, or Learn How to Play.
 */
export default function Home({ onEnterGroup, onBackStore }) {
  const inviteParams = (() => {
    try {
      const hashQuery = (window.location.hash || "").split("?")[1] || "";
      const params = new URLSearchParams(hashQuery || window.location.search);
      const code = (params.get("join") || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
      const gName = (params.get("name") || "").trim().slice(0, 40);
      return { code, groupName: gName };
    } catch {
      return { code: "", groupName: "" };
    }
  })();
  const initialJoinCode = inviteParams.code;
  const [inviteGroupName, setInviteGroupName] = useState(inviteParams.groupName);
  const [mode, setMode] = useState(initialJoinCode ? "join" : "splash"); // "splash" | "create" | "join" | "rules" | "resume"

  useEffect(() => {
    if (!initialJoinCode || inviteGroupName) return;
    let active = true;
    apiFetch(`/invite?groupCode=${encodeURIComponent(initialJoinCode)}`)
      .then((data) => {
        if (active && data?.name) setInviteGroupName(data.name);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [initialJoinCode, inviteGroupName]);
  const [groupName, setGroupName] = useState("");
  const [hostNick, setHostNick] = useState("");
  const [exchangeTime, setExchangeTime] = useState("24 Dec, 11:00 AM");
  const [editingTime, setEditingTime] = useState(false);
  const [joinCode, setJoinCode] = useState(initialJoinCode);
  const [joinNick, setJoinNick] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleCreate(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await apiFetch("/group", {
        method: "POST",
        body: { name: groupName, nickname: hostNick },
      });
      onEnterGroup({
        groupCode: res.groupCode,
        memberId: res.memberId,
        token: res.token,
        nickname: hostNick,
        exchangeTime,
        isOrganizer: true,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleJoin(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const code = joinCode.trim().toUpperCase();
      const res = await apiFetch("/join", {
        method: "POST",
        body: { groupCode: code, nickname: joinNick },
      });
      onEnterGroup({
        groupCode: code,
        memberId: res.memberId,
        token: res.token,
        nickname: joinNick,
        isOrganizer: false,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDemoSeed() {
    setError("");
    setBusy(true);
    try {
      const res = await apiFetch("/demo/seed", { method: "POST" });
      const bharadwaj = res.members[0];
      onEnterGroup({
        groupCode: res.groupCode,
        memberId: bharadwaj.id,
        token: bharadwaj.token,
        nickname: bharadwaj.nickname,
        isOrganizer: true,
        demoMembers: res.members,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const savedSessions = getSavedSessions();

  if (mode === "create") {
    return (
      <form className="santa-entry group-details-screen fade-in-up" onSubmit={handleCreate}>
        <div className="santa-entry-top">
          <button
            className="circle-back"
            onClick={() => setMode("splash")}
            type="button"
            title="Back"
          >
            <Icon icon="lucide:arrow-left" width="18" />
          </button>
          <span className="gd-header-title">Group Details</span>
          <button
            className="circle-back"
            onClick={() => setMode("rules")}
            type="button"
            title="How to play"
          >
            <Icon icon="lucide:help-circle" width="18" />
          </button>
        </div>

        <div className="festive-lights" aria-hidden="true">
          🔴 🟢 🟡 🔴 🟢 🟡 🔴 🟢
        </div>

        {error && <div className="alert-err">{error}</div>}

        <div className="gd-field">
          <div className="gd-label">Name your group <span className="gd-info">i</span></div>
          <div className="gd-input-wrap">
            <input
              className="gd-input"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value.slice(0, 50))}
              placeholder="eg. Office elves"
              maxLength={50}
              required
            />
            <span className="gd-counter">{groupName.length}/50</span>
          </div>
        </div>

        <div className="gd-field">
          <div className="gd-label">Enter your name <span className="gd-info">i</span></div>
          <div className="gd-input-wrap">
            <input
              className="gd-input"
              value={hostNick}
              onChange={(e) => setHostNick(e.target.value.slice(0, 50))}
              placeholder="eg. Bharadwaj Das"
              maxLength={50}
              required
            />
            <span className="gd-counter">{hostNick.length}/50</span>
          </div>
          <div className="gd-hint">Full name, please! Help Santa identify you easily</div>
        </div>

        <div className="gd-field">
          <div className="gd-label">Exchange date and time <span className="gd-info">i</span></div>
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

        <div className="gd-note-box">
          You can add gift budget, gift exchange location &amp; note to the group later.
        </div>

        <button
          className="btn btn-santa-primary btn-full"
          style={{ marginTop: 22 }}
          disabled={busy || !groupName.trim() || !hostNick.trim()}
          type="submit"
        >
          {busy ? "Creating..." : "Create group"}
        </button>
      </form>
    );
  }

  return (
    <div className="santa-entry">
      <div className="santa-entry-top">
        {onBackStore && (
          <button className="circle-back" onClick={onBackStore} type="button" title="Back to Store">
            <Icon icon="lucide:arrow-left" width="18" />
          </button>
        )}
        <span className="muted" style={{ color: "#d1fae5" }}>KrisKart</span>
        <span style={{ width: 38 }} />
      </div>

      <CeilingSignboard />
      <p className="santa-subtitle">
        Be someone&apos;s Santa, keep it a secret and surprise them with a gift!
      </p>

      {error && <div className="alert-err">{error}</div>}

      {mode === "splash" && (
        <div className="santa-actions">
          <button
            className="btn btn-santa-primary btn-full"
            onClick={() => setMode("create")}
            type="button"
          >
            Create group
          </button>

          <button
            className="btn btn-outline btn-full"
            style={{ marginTop: 10, padding: "11px" }}
            onClick={() => setMode("join")}
            type="button"
          >
            Join with group code
          </button>

          <button
            className="btn btn-green btn-full"
            style={{ marginTop: 10 }}
            onClick={handleDemoSeed}
            disabled={busy}
            type="button"
          >
            {busy ? "Loading..." : <><Icon icon="lucide:sparkles" width="17" /> Load 10-Friend Demo Group</>}
          </button>

          <button
            className="btn-link-gold"
            onClick={() => setMode("rules")}
            type="button"
            style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
          >
            <Icon icon="lucide:book-open" width="16" /> Learn how to play
          </button>

          {savedSessions.length > 0 && (
            <div style={{ marginTop: 14 }}>
              <button
                className="btn-link-muted"
                onClick={() => setMode("resume")}
                type="button"
              >
                Resume a saved group ({savedSessions.length}) ▾
              </button>
            </div>
          )}
        </div>
      )}

      {mode === "join" && initialJoinCode ? (
        <form className="fade-in-up" style={{ marginTop: 12 }} onSubmit={handleJoin}>
          <div className="candy-card" style={{ textAlign: "center", padding: "26px 20px" }}>
            <div style={{ fontSize: "0.72rem", fontWeight: 800, letterSpacing: 1.4, color: "#991b1b" }}>
              YOU&apos;RE INVITED TO PLAY SECRET SANTA
            </div>
            <div
              style={{
                fontFamily: "Georgia, serif",
                fontSize: "2rem",
                fontWeight: 800,
                color: "#292524",
                margin: "8px 0 4px",
              }}
            >
              {inviteGroupName || "Secret Santa Group"}
            </div>
            <ParchmentDivider />
          </div>

          <div className="lobby-dark-section" style={{ textAlign: "left", marginTop: 14 }}>
            <label style={{ color: "#fef3c7", fontSize: "0.95rem", marginTop: 0 }}>
              Enter your name to join the group
            </label>
            <input
              value={joinNick}
              onChange={(e) => setJoinNick(e.target.value)}
              placeholder="e.g. Krishna"
              autoFocus
              required
            />
            <div style={{ fontSize: "0.76rem", color: "#d1d5db", marginTop: 4, marginBottom: 14 }}>
              Full name, please! Help Santa identify you easily.
            </div>
            <button className="btn btn-santa-primary btn-full" disabled={busy} type="submit">
              {busy ? "Joining..." : "Join the group"}
            </button>
          </div>
        </form>
      ) : mode === "join" && (
        <form className="card fade-in-up" style={{ textAlign: "left", marginTop: 16 }} onSubmit={handleJoin}>
          <h3>Join with Group Code</h3>
          <label>Group Code (6 chars)</label>
          <input
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
            placeholder="e.g. JWCGLM"
            maxLength={6}
            required
          />
          <label>Your Nickname</label>
          <input
            value={joinNick}
            onChange={(e) => setJoinNick(e.target.value)}
            placeholder="e.g. Krishna"
            required
          />
          <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 14 }}>
            <button className="btn btn-santa-primary btn-full" disabled={busy} type="submit">
              {busy ? "Joining..." : "Join Group"}
            </button>
            <button className="btn btn-green btn-full" onClick={() => setMode("splash")} type="button">
              ← Back
            </button>
          </div>
        </form>
      )}

      {mode === "rules" && (
        <div className="card fade-in-up" style={{ textAlign: "left", marginTop: 16 }}>
          <h3 style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Icon icon="lucide:book-open" width="18" /> How KrisKart Secret Santa Works
          </h3>
          <ol style={{ paddingLeft: 18, lineHeight: 1.6 }}>
            <li><strong>Create or Join</strong> a group with at least 3 friends.</li>
            <li><strong>Set your budget, needs, likes &amp; private address</strong> (hidden from your Santa).</li>
            <li><strong>Draw &amp; Unfold your chit</strong> — cycles ensure nobody gets a mutual pair and similar budgets match!</li>
            <li><strong>Shop smart bundles</strong> under budget and checkout to their hidden address.</li>
          </ol>
          <button className="btn btn-green btn-full" onClick={() => setMode("splash")} type="button">
            Got it!
          </button>
        </div>
      )}

      {mode === "resume" && (
        <div className="card fade-in-up" style={{ marginTop: 16, textAlign: "left" }}>
          <h3>Your Saved Groups</h3>
          <div className="pill-row">
            {savedSessions.map((s) => (
              <button
                key={`${s.groupCode}-${s.memberId}`}
                className="pill"
                type="button"
                onClick={() => onEnterGroup(s)}
              >
                {s.nickname} {s.isOrganizer ? "(Admin)" : ""} • {s.groupCode}
              </button>
            ))}
          </div>
          <button className="btn btn-green btn-full" onClick={() => setMode("splash")} type="button">
            ← Back
          </button>
        </div>
      )}
    </div>
  );
}
