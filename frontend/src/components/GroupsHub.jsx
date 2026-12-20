import { useEffect, useState } from "react";
import { Icon } from "@iconify/react";
import { apiFetch, getSavedSessions, hasRevealed } from "../api";
import CeilingSignboard from "./CeilingSignboard";
import { ParchmentDivider } from "./SantaSignboard";

/**
 * My Groups Hub: Shows all created/joined groups as stacked candy-cane cards
 * with postage-stamp status badges and a floating "+ Create new group" button.
 */
export default function GroupsHub({ onOpenGroup, onCreateNew, onBackStore }) {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copiedCode, setCopiedCode] = useState("");

  useEffect(() => {
    const saved = getSavedSessions();
    // Keep one representative session per groupCode (prefer organizer).
    const byCode = new Map();
    for (const s of saved) {
      const prev = byCode.get(s.groupCode);
      if (!prev || (!prev.isOrganizer && s.isOrganizer)) {
        byCode.set(s.groupCode, s);
      }
    }
    const unique = Array.from(byCode.values());

    Promise.all(
      unique.map(async (sess) => {
        try {
          const info = await apiFetch("/group", { session: sess });
          return { sess, info };
        } catch {
          return { sess, info: null };
        }
      })
    )
      .then((res) => setGroups(res.filter((g) => g.info !== null)))
      .finally(() => setLoading(false));
  }, []);

  function handleInvite(code, name) {
    const shareUrl = `${window.location.origin}/#/home?join=${code}`;
    const title = `KrisKart Secret Santa — ${name}`;
    const text = `Hey, you're invited to play Secret Santa in "${name}" on KrisKart!\nTap to join directly: ${shareUrl}`;
    if (navigator.share) {
      navigator.share({ title, text, url: shareUrl }).catch(() => {
        navigator.clipboard?.writeText(text).catch(() => {});
      });
    } else {
      navigator.clipboard?.writeText(text).catch(() => {});
    }
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(""), 2200);
  }

  return (
    <div className="hub-wrap hub-desktop-wrap">
      <div className="csb-page-top">
        <CeilingSignboard />
      </div>

      <div className="santa-entry-top hub-header-bar">
        <button className="circle-back" onClick={onBackStore} type="button" title="Back to Store">
          <Icon icon="lucide:arrow-left" width="18" />
        </button>
        <span className="hub-header-label">My Groups</span>
        <button className="btn-hub-create hub-header-create-btn" onClick={onCreateNew} type="button">
          + Create new group
        </button>
        <span className="hub-header-spacer" style={{ width: 38 }} />
      </div>

      {loading && <div className="card">Loading your Secret Santa groups...</div>}

      {!loading && groups.length === 0 && (
        <div className="festive-panel" style={{ textAlign: "center", color: "#fff" }}>
          <p>No active groups yet — create one or load the 10-friend demo!</p>
          <button className="btn btn-santa-primary" onClick={onCreateNew} type="button">
            + Create new group
          </button>
        </div>
      )}

      <div
        className={`hub-cards-grid${
          groups.length === 1 ? " hub-cards-single" : groups.length === 2 ? " hub-cards-two" : ""
        }`}
      >
      {groups.map(({ sess, info }) => {
        const count = info.members.filter((m) => m.active !== false).length;
        const needMore = Math.max(0, 3 - count);
        const isDrawn = info.status === "drawn";
        const me = info.members.find((m) => m.id === sess.memberId);
        const isRemoved = Boolean(me && me.active === false);

        return (
          <div className="candy-card hub-card" key={sess.groupCode}>
            <div className="hub-card-name">{info.name}</div>
            <div className="hub-card-sub">
              {sess.isOrganizer ? "CREATED BY YOU" : `JOINED AS ${sess.nickname.toUpperCase()}`}
            </div>

            <div className="hub-meta-line">
              <span>{sess.exchangeTime || "24 Dec, 11:00 AM"}</span>
              <span>•</span>
              <span className="mini-dot">{sess.nickname[0]?.toUpperCase()}</span>
              <span>{count} Joined</span>
            </div>

            <ParchmentDivider />

            <div className="hub-stamp-row">
              <div className="postage-stamp">
                <div className="stamp-top">
                  {isRemoved ? "STATUS" : isDrawn ? "STATUS" : "NEED"}
                </div>
                <div className="stamp-num">
                  {isRemoved ? (
                    <Icon icon="lucide:user-x" width="22" />
                  ) : isDrawn ? (
                    <Icon icon="lucide:gift" width="22" />
                  ) : (
                    needMore
                  )}
                </div>
                <div className="stamp-bot">
                  {isRemoved ? "removed" : isDrawn ? "drawn" : needMore === 0 ? "ready!" : "more"}
                </div>
              </div>

              <div style={{ textAlign: "left" }}>
                <div className="hub-stamp-title">
                  {isRemoved
                    ? "Removed from draw"
                    : isDrawn
                    ? "Be the best Secret Santa"
                    : needMore > 0
                    ? "Invite more members"
                    : "Match Santas in the group"}
                </div>
                <div className="muted">
                  {isRemoved
                    ? "You don't have a Secret Santa match in this group"
                    : isDrawn
                    ? "It's time to choose the perfect gift"
                    : needMore > 0
                    ? "You'll need at least 3 members to play"
                    : "Everyone finds out who they're gifting"}
                </div>
              </div>
            </div>

            {isRemoved ? (
              <button
                className="btn btn-outline btn-full hub-card-cta"
                onClick={() => onOpenGroup(sess, "lobby")}
                type="button"
                style={{ color: "#44403c", borderColor: "#a8a29e" }}
              >
                No longer in draw
              </button>
            ) : isDrawn ? (
              <button
                className="btn btn-santa-primary btn-full hub-card-cta"
                onClick={() =>
                  onOpenGroup(sess, hasRevealed(sess.groupCode, sess.memberId) ? "shop" : "reveal")
                }
                type="button"
              >
                Buy gift now
              </button>
            ) : needMore > 0 ? (
              <button
                className="btn btn-santa-primary btn-full hub-card-cta"
                onClick={() => handleInvite(sess.groupCode, info.name)}
                type="button"
              >
                {copiedCode === sess.groupCode
                  ? `✓ Copied Code (${sess.groupCode})`
                  : "Invite members"}
              </button>
            ) : (
              <button
                className="btn btn-santa-primary btn-full hub-card-cta"
                onClick={() => onOpenGroup(sess, "lobby")}
                type="button"
              >
                Match Santas
              </button>
            )}

            <button
              className="hub-details-link"
              onClick={() => onOpenGroup(sess)}
              type="button"
            >
              View group details &gt;
            </button>
          </div>
        );
      })}
      </div>

      <div className="hub-floating-wrap hub-floating-mobile-only">
        <button className="btn-hub-create" onClick={onCreateNew} type="button">
          + Create new group
        </button>
      </div>
    </div>
  );
}
