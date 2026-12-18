import { useEffect, useState } from "react";
import { apiFetch } from "../api";

/**
 * Animated Reveal screen inspired by Blinkit's Santa's Bowl & Chit Unfold:
 * 1. "Santa's bowl is ready" -> Tap to reveal
 * 2. "Unfolding your chit..." (smooth 1.2s animation)
 * 3. "YOU'RE THE SANTA FOR <Name>" + needs/likes + "Buy gift now"
 */
export default function Reveal({ session, onBackLobby, onGoShop }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [stage, setStage] = useState("bowl"); // "bowl" | "unfolding" | "revealed"

  useEffect(() => {
    setLoading(true);
    setError("");
    setStage("bowl");
    apiFetch("/my-assignment", { session })
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [session.memberId, session.groupCode]);

  function handleTapReveal() {
    setStage("unfolding");
    setTimeout(() => setStage("revealed"), 1200);
  }

  if (loading) return <div className="card">Preparing Santa&apos;s bowl...</div>;
  if (error) {
    return (
      <div className="card">
        <div className="alert-err">{error}</div>
        <button className="btn btn-green" onClick={onBackLobby} type="button">
          Back to Lobby
        </button>
      </div>
    );
  }

  const { receiver, yourBudget, changed } = data;

  if (stage === "bowl") {
    return (
      <div className="festive-panel reveal-box">
        <h2 style={{ color: "#fef3c7", marginBottom: 6 }}>Santa&apos;s bowl is ready</h2>
        <p style={{ color: "#d1fae5", marginBottom: 18 }}>
          Tap to draw the name of the person you&apos;ll be gifting
        </p>
        <div className="bowl-graphic">🥣✨</div>
        <button className="btn btn-red btn-full" onClick={handleTapReveal} type="button">
          Tap to reveal
        </button>
      </div>
    );
  }

  if (stage === "unfolding") {
    return (
      <div className="festive-panel reveal-box">
        <h2 style={{ color: "#fef3c7" }}>Unfolding your chit...</h2>
        <div className="chit-unfold">📜</div>
        <p style={{ color: "#a7f3d0" }}>Keeping everyone else&apos;s match secret 🔒</p>
      </div>
    );
  }

  return (
    <div className="candy-card reveal-box fade-in-up">
      {changed && (
        <div className="alert-info">
          🔄 Your assignment was updated after a member dropped out — everyone else&apos;s secret stayed untouched!
        </div>
      )}

      <div className="muted">YOU&apos;RE THE SANTA FOR</div>
      <div className="ornament-big">{receiver.nickname[0]?.toUpperCase()}</div>
      <div className="reveal-name">{receiver.nickname}</div>
      <div className="muted">📍 Delivering to {receiver.city} (exact address hidden)</div>

      <div style={{ margin: "14px 0" }}>
        <strong>Your Gift Budget:</strong> ₹{yourBudget}
      </div>

      <div className="pill-row" style={{ justifyContent: "center" }}>
        {(receiver.needs || []).map((n, i) => (
          <span className="tag tag-ok" key={`n-${i}`}>Need: {n}</span>
        ))}
        {(receiver.likes || []).map((l, i) => (
          <span className="tag tag-wait" key={`l-${i}`}>Likes: {l}</span>
        ))}
      </div>

      <div style={{ display: "flex", gap: 10, justifyContent: "center", marginTop: 18, flexWrap: "wrap" }}>
        <button className="btn btn-green" onClick={onBackLobby} type="button">
          ← Back to Lobby
        </button>
        <button className="btn btn-red" onClick={onGoShop} type="button">
          🛍️ Buy gift now
        </button>
      </div>
    </div>
  );
}
