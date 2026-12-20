import { useEffect, useState } from "react";
import { Icon } from "@iconify/react";
import { Lottie } from "lottie-react";
import { apiFetch, hasRevealed, markRevealed } from "../api";

/**
 * Animated Reveal flow:
 * 1. "Santa's bowl is ready" (Santa holding golden bowl illustration) -> Tap to reveal
 * 2. "Unfolding your chit..." (glowing paper chit animation)
 * 3. Giftee's name + folded "Dear Santa" preference note card + "Buy gift now"
 */
export default function Reveal({ session, onBackLobby, onGoShop }) {
  const alreadyRevealed = hasRevealed(session.groupCode, session.memberId);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [stage, setStage] = useState(alreadyRevealed ? "revealed" : "bowl"); // "bowl" | "unfolding" | "revealed"

  useEffect(() => {
    const seen = hasRevealed(session.groupCode, session.memberId);
    setLoading(true);
    setError("");
    setStage(seen ? "revealed" : "bowl");
    apiFetch("/my-assignment", { session })
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [session.memberId, session.groupCode]);

  function handleTapReveal() {
    setStage("unfolding");
    markRevealed(session.groupCode, session.memberId);
    setTimeout(() => setStage("revealed"), 1550);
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
      <div className="santa-bowl-fullscreen fade-in-up">
        <div className="santa-room-vignette" aria-hidden="true" />
        <img
          src="/assets/santa-holding-bowl.jpg"
          alt="Santa holding bowl of folded chits"
          className="santa-bowl-bg"
        />
        <div className="candle-warm-glow" aria-hidden="true" />
        <div className="room-candle" aria-hidden="true">
          <div className="room-candle-flame" />
          <div className="room-candle-wick" />
          <div className="room-candle-wax" />
          <div className="room-candle-holder" />
        </div>
        <div className="santa-bowl-scrim-top">
          <div className="fullscreen-top-nav">
            <button className="circle-back" onClick={onBackLobby} type="button" title="Back to Lobby">
              ←
            </button>
          </div>
          <h2 style={{ color: "#fef3c7", fontFamily: "Georgia, serif", fontSize: "clamp(1.65rem, 4vw, 2.3rem)", margin: "0 0 8px" }}>
            Santa&apos;s bowl is ready
          </h2>
          <p style={{ color: "#e5e7eb", margin: "0 auto", maxWidth: 320, fontSize: "0.98rem" }}>
            Tap to draw the name of the person you&apos;ll be gifting
          </p>
        </div>
        <div className="santa-bowl-scrim-bot">
          <button
            className="btn btn-santa-primary"
            style={{ width: "min(420px, 100%)" }}
            onClick={handleTapReveal}
            type="button"
          >
            Tap to reveal
          </button>
        </div>
      </div>
    );
  }

  if (stage === "unfolding") {
    return (
      <div className="chit-fullscreen">
        <div className="candle-warm-glow" aria-hidden="true" />
        <h2 style={{ color: "#fef3c7", fontFamily: "Georgia, serif", fontSize: "clamp(1.6rem, 4vw, 2.2rem)", margin: 0, position: "relative", zIndex: 2 }}>
          Unfolding your chit...
        </h2>
        <div className="chit-paper-glow" style={{ position: "relative", zIndex: 2 }} aria-hidden="true" />
        <p style={{ color: "#a7f3d0", fontSize: "0.92rem", position: "relative", zIndex: 2, display: "inline-flex", alignItems: "center", gap: 6 }}>
          Keeping everyone else&apos;s match secret <Icon icon="lucide:lock" width="15" />
        </p>
      </div>
    );
  }

  const needsList = receiver.needs || [];
  const likesList = receiver.likes || [];

  return (
    <div className="hub-wrap fade-in-up" style={{ paddingBottom: 24, textAlign: "center" }}>
      {changed && (
        <div className="alert-info" style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <Icon icon="lucide:refresh-cw" width="16" /> Your assignment was updated after a member dropped out — everyone else&apos;s secret stayed untouched!
        </div>
      )}

      <div style={{ fontSize: "0.78rem", letterSpacing: 1.4, color: "#fde68a", fontWeight: 700 }}>
        YOU&apos;RE THE SANTA FOR
      </div>
      <div className="ornament-sparkle-wrap">
        <div className="ornament-sparkle-lottie" aria-hidden="true">
          <Lottie
            src="/assets/sparkles.json"
            loop
            autoplay
            speed={0.45}
            style={{ width: "100%", height: "100%" }}
          />
        </div>
        <div className="ornament-big">{receiver.nickname[0]?.toUpperCase()}</div>
      </div>
      <div
        style={{
          fontFamily: "Georgia, serif",
          fontSize: "2rem",
          fontWeight: 800,
          color: "#fef3c7",
          margin: "4px 0 14px",
        }}
      >
        {receiver.nickname}
      </div>

      {/* Giftee's curled paper preference card */}
      <div className="dear-santa-note" style={{ textAlign: "left", maxWidth: 420, margin: "0 auto 18px" }}>
        <div className="dsn-salute">Dear Santa,</div>
        {needsList.length > 0 && (
          <div className="dsn-line">
            I&apos;d love something like{" "}
            <span className="dsn-highlight">{needsList.join(", ")}.</span>
          </div>
        )}
        {likesList.length > 0 && (
          <div className="dsn-line">Likes: {likesList.join(", ")}</div>
        )}
        {needsList.length === 0 && likesList.length === 0 && (
          <div className="dsn-line">Here&apos;s a clue — the choice is up to you!</div>
        )}
        <div className="dsn-divider" />
        <div className="dsn-addr">
          <Icon icon="lucide:map-pin" width="16" style={{ flexShrink: 0, marginTop: 2 }} />
          <span>Delivering to {receiver.nickname}, {receiver.city} (exact address hidden)</span>
        </div>
        <div className="dsn-curl" aria-hidden="true" />
      </div>

      <div style={{ color: "#d1fae5", marginBottom: 16, fontSize: "0.95rem" }}>
        Your Gift Budget: <strong style={{ color: "#fde68a" }}>₹{yourBudget}</strong>
      </div>

      <button className="btn btn-santa-primary btn-full" onClick={onGoShop} type="button">
        Buy gift now
      </button>
      <button
        className="btn-link-gold"
        style={{ display: "block", margin: "14px auto 0" }}
        onClick={onBackLobby}
        type="button"
      >
        ← Back to Lobby
      </button>
    </div>
  );
}
