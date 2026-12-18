import { useState } from "react";
import { apiFetch } from "../api";

/**
 * Home screen: Create a group, Join with code, or 1-click Load Demo Group.
 */
export default function Home({ onEnterGroup }) {
  const [groupName, setGroupName] = useState("Jagannath Secret Santa");
  const [hostNick, setHostNick] = useState("Bharadwaj");
  const [joinCode, setJoinCode] = useState("");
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
        demoMembers: res.members,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="hero-card">
        <span className="badge-gold">🎄 KrisKart Secret Santa</span>
        <h1>Let&apos;s play Secret Santa</h1>
        <p>
          Budget-fair matching, smart gift bundles, and hidden-address checkout
          so nobody ever guesses their Santa.
        </p>
        <button
          className="btn btn-red"
          onClick={handleDemoSeed}
          disabled={busy}
          type="button"
        >
          {busy ? "Loading..." : "✨ Load 10-Friend Demo Group"}
        </button>
      </div>

      {error && <div className="alert-err">{error}</div>}

      <div className="grid-2">
        <form className="card" onSubmit={handleCreate}>
          <h2>Create a Group</h2>
          <label>Group Name</label>
          <input
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
            placeholder="e.g. Jagannath Hostel"
            required
          />
          <label>Your Nickname</label>
          <input
            value={hostNick}
            onChange={(e) => setHostNick(e.target.value)}
            placeholder="e.g. Bharadwaj"
            required
          />
          <button className="btn btn-red btn-full" disabled={busy} type="submit">
            Create Group
          </button>
        </form>

        <form className="card" onSubmit={handleJoin}>
          <h2>Join with Code</h2>
          <label>Group Code (6 chars)</label>
          <input
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
            placeholder="e.g. 2TGS89"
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
          <button className="btn btn-green btn-full" disabled={busy} type="submit">
            Join Group
          </button>
        </form>
      </div>
    </div>
  );
}
