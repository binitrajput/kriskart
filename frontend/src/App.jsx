import { useState } from "react";
import { clearSession, getSavedSessions, getSession, hasRevealed, saveSession } from "./api";
import Checkout from "./components/Checkout";
import GroupsHub from "./components/GroupsHub";
import Home from "./components/Home";
import Lobby from "./components/Lobby";
import Reveal from "./components/Reveal";
import Shop from "./components/Shop";
import SnowfallCanvas from "./components/SnowfallCanvas";
import Storefront from "./components/Storefront";

export default function App() {
  const [session, setSession] = useState(() => getSession());
  // Start on the real KrisKart Storefront first!
  const [screen, setScreen] = useState("store");
  const [checkoutData, setCheckoutData] = useState(null);

  function handleEnterGroup(newSession) {
    saveSession(newSession);
    setSession(newSession);
    setScreen("lobby");
  }

  function handleSwitchMember(memberId) {
    const groupSaved = getSavedSessions().filter((s) => s.groupCode === session?.groupCode);
    const fromDemo = session?.demoMembers?.find((m) => m.id === memberId);
    const fromSaved = groupSaved.find((s) => s.memberId === memberId);
    const picked = fromDemo
      ? {
          ...session,
          memberId: fromDemo.id,
          token: fromDemo.token,
          nickname: fromDemo.nickname,
          isOrganizer: Boolean(fromDemo.isOrganizer),
        }
      : fromSaved
      ? { ...session, ...fromSaved }
      : null;
    if (!picked) return;
    saveSession(picked);
    setSession(picked);
  }

  function handleLeave() {
    clearSession();
    setSession(null);
    setCheckoutData(null);
    setScreen("store");
  }

  const switchableMembers = session?.demoMembers
    ? session.demoMembers.map((m) => ({
        id: m.id,
        nickname: m.nickname,
        isOrganizer: Boolean(m.isOrganizer),
      }))
    : getSavedSessions()
        .filter((s) => s.groupCode === session?.groupCode)
        .map((s) => ({
          id: s.memberId,
          nickname: s.nickname,
          isOrganizer: Boolean(s.isOrganizer),
        }));

  function handlePlaySanta() {
    if (getSavedSessions().length > 0) {
      setScreen("hub");
    } else {
      setScreen("home");
    }
  }

  const isSantaGameScreen =
    screen === "home" || screen === "hub" || screen === "lobby" || screen === "reveal";

  return (
    <div className={isSantaGameScreen ? "santa-game-bg-shell" : ""}>
      {isSantaGameScreen && <div className="santa-game-bg-layer" aria-hidden="true" />}
      {isSantaGameScreen && <SnowfallCanvas />}
      {session && switchableMembers.length > 1 && screen !== "store" && (
        <div className="floating-switcher">
          <select
            value={session.memberId}
            onChange={(e) => handleSwitchMember(e.target.value)}
            className="member-switcher"
            title="Switch saved member"
          >
            {switchableMembers.map((m) => (
              <option key={m.id} value={m.id}>
                View as: {m.nickname} {m.isOrganizer ? "(Admin)" : ""}
              </option>
            ))}
          </select>
        </div>
      )}

      <main
        className={`container${
          screen === "store" ||
          screen === "shop" ||
          screen === "checkout" ||
          screen === "lobby" ||
          screen === "hub"
            ? " container-wide"
            : ""
        }`}
      >
        {screen === "store" && (
          <Storefront
            session={session}
            onPlaySanta={handlePlaySanta}
            onOpenSantaShop={() =>
              setScreen(
                !session
                  ? "home"
                  : hasRevealed(session.groupCode, session.memberId)
                  ? "shop"
                  : "reveal"
              )
            }
          />
        )}
        {screen === "hub" && (
          <GroupsHub
            onOpenGroup={(sess, nextScreen = "lobby") => {
              saveSession(sess);
              setSession(sess);
              setScreen(nextScreen);
            }}
            onCreateNew={() => setScreen("home")}
            onBackStore={() => setScreen("store")}
          />
        )}
        {screen === "home" && (
          <Home onEnterGroup={handleEnterGroup} onBackStore={() => setScreen("store")} />
        )}
        {screen === "lobby" && session && (
          <Lobby
            session={session}
            onGoReveal={() => setScreen("reveal")}
            onGoShop={() => setScreen("shop")}
            onBackHub={() => setScreen(getSavedSessions().length > 0 ? "hub" : "store")}
            onDeleted={() => {
              setSession(null);
              setScreen(getSavedSessions().length > 0 ? "hub" : "home");
            }}
          />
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
            onBackReveal={() => setScreen("lobby")}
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
