import { useEffect, useState } from "react";
import { apiFetch } from "../api";

/**
 * Reveal screen: Shows who you are Secret Santa for, their needs/likes,
 * and whether your match was updated after a dropout.
 */
export default function Reveal({ session, onBackLobby, onGoShop }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    setError("");
    apiFetch("/my-assignment", { session })
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [session.memberId, session.groupCode]);

  if (loading) return <div className="card">Unwrapping your Secret Santa match...</div>;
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

  return (
    <div className="candy-card reveal-box">
      {changed && (
        <div className="alert-info">
          🔄 Your assignment was updated after a member dropped out — everyone else&apos;s secret stayed untouched!
        </div>
      )}

      <div className="muted">🎅 YOU ARE SECRET SANTA FOR</div>
      <div className="reveal-name">{receiver.nickname}</div>
      <div className="muted">📍 Delivering to {receiver.city} (exact address hidden)</div>

      <div style={{ margin: "16px 0" }}>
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

      <div style={{ display: "flex", gap: 10, justifyContent: "center", marginTop: 18 }}>
        <button className="btn btn-green" onClick={onBackLobby} type="button">
          ← Back to Lobby
        </button>
        <button
          className="btn btn-red"
          onClick={onGoShop}
          type="button"
        >
          🛍️ Shop for {receiver.nickname}
        </button>
      </div>
    </div>
  );
}
