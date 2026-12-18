import { useState } from "react";
import { clearSession, getSession, saveSession } from "./api";
import Checkout from "./components/Checkout";
import Home from "./components/Home";
import Lobby from "./components/Lobby";
import Reveal from "./components/Reveal";
import Shop from "./components/Shop";

export default function App() {
  const [session, setSession] = useState(() => getSession());
  const [screen, setScreen] = useState(() => (getSession() ? "lobby" : "home"));
  const [checkoutData, setCheckoutData] = useState(null);

  function handleEnterGroup(newSession) {
    saveSession(newSession);
    setSession(newSession);
    setScreen("lobby");
  }

  function handleSwitchDemoMember(memberId) {
    const picked = session?.demoMembers?.find((m) => m.id === memberId);
    if (!picked) return;
    const updated = {
      ...session,
      memberId: picked.id,
      token: picked.token,
      nickname: picked.nickname,
    };
    saveSession(updated);
    setSession(updated);
  }

  function handleLeave() {
    clearSession();
    setSession(null);
    setCheckoutData(null);
    setScreen("home");
  }

  return (
    <div>
      <header className="topbar">
        <div
          className="brand"
          onClick={() => setScreen(session ? "lobby" : "home")}
          style={{ cursor: "pointer" }}
        >
          🎁 KrisKart <span className="badge-gold">Secret Santa</span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {session?.demoMembers && (
            <select
              value={session.memberId}
              onChange={(e) => handleSwitchDemoMember(e.target.value)}
              style={{ width: "auto", padding: "5px 8px", fontSize: "0.82rem" }}
              title="Switch demo friend"
            >
              {session.demoMembers.map((m) => (
                <option key={m.id} value={m.id}>
                  View as: {m.nickname} {m.isOrganizer ? "(Admin)" : ""}
                </option>
              ))}
            </select>
          )}
          {session && (
            <button className="btn btn-outline" onClick={handleLeave} type="button">
              Exit ({session.groupCode})
            </button>
          )}
        </div>
      </header>

      <main className="container">
        {screen === "home" && <Home onEnterGroup={handleEnterGroup} />}
        {screen === "lobby" && session && (
          <Lobby session={session} onGoReveal={() => setScreen("reveal")} />
        )}
        {screen === "reveal" && session && (
          <Reveal
            session={session}
            onBackLobby={() => setScreen("lobby")}
            onGoShop={() => setScreen("shop")}
          />
        )}
        {screen === "shop" && session && (
          <Shop
            session={session}
            onBackReveal={() => setScreen("reveal")}
            onGoCheckout={(data) => {
              setCheckoutData(data);
              setScreen("checkout");
            }}
          />
        )}
        {screen === "checkout" && session && checkoutData && (
          <Checkout
            session={session}
            checkoutData={checkoutData}
            onBackShop={() => setScreen("shop")}
            onBackLobby={() => setScreen("lobby")}
          />
        )}
      </main>
    </div>
  );
}
