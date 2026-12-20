import { useEffect, useState } from "react";
import { Icon } from "@iconify/react";
import { Lottie } from "lottie-react";
import { apiFetch, hasRevealed, removeSavedGroup } from "../api";
import { shareGroupInvite } from "../inviteCard";
import EditGroupSheet, { loadGroupMeta } from "./EditGroupSheet";
import PreferencesSheet, { loadMyPrefsPreview } from "./PreferencesSheet";
import CeilingSignboard from "./CeilingSignboard";
import { ParchmentDivider } from "./SantaSignboard";

/**
 * Festive dark-green Lobby screen:
 * Candy-cane card + postage stamp, post-draw "YOU'RE THE SANTA FOR" showcase,
 * ornament-avatar members, "Dear Santa" preferences note, Delete group, and Draw confirmation.
 */
export default function Lobby({ session, onGoReveal, onGoShop, onBackHub, onDeleted }) {
  const [group, setGroup] = useState(null);
  const [assignment, setAssignment] = useState(null);
  const [showAllMembers, setShowAllMembers] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [showPrefs, setShowPrefs] = useState(false);
  const [myProfile, setMyProfile] = useState(null);
  const [myPrefs, setMyPrefs] = useState(() =>
    loadMyPrefsPreview(session.groupCode, session.memberId)
  );
  const [showEditGroup, setShowEditGroup] = useState(false);
  const [showDrawModal, setShowDrawModal] = useState(false);
  const [matchingAnim, setMatchingAnim] = useState(false);
  const [copied, setCopied] = useState(false);
  const [groupMeta, setGroupMeta] = useState(() =>
    loadGroupMeta(session.groupCode, "", session.exchangeTime || "24 Dec, 11:00 AM")
  );

  // Organizer exclusions & dropout
  const [pairA, setPairA] = useState("");
  const [pairB, setPairB] = useState("");
  const [dropoutId, setDropoutId] = useState("");

  async function loadGroup() {
    setError("");
    try {
      const data = await apiFetch("/group", { session });
      setGroup(data);
      const profile = await apiFetch("/profile", { session }).catch(() => null);
      setMyProfile(profile);
      const savedPrefs = loadMyPrefsPreview(session.groupCode, session.memberId);
      setMyPrefs(
        profile?.profileComplete
          ? {
              ...savedPrefs,
              budget: profile.budget,
              needs: profile.needs || [],
              favorites: (profile.likes || []).filter(
                (like) => like.trim().toLowerCase() !== (savedPrefs?.note || "").trim().toLowerCase()
              ),
              address: profile.address || {},
              addressPreview: [profile.address?.line, profile.address?.city]
                .filter(Boolean)
                .join(", "),
            }
          : savedPrefs
      );
      const localMeta = loadGroupMeta(
        session.groupCode,
        data.name,
        session.exchangeTime || "24 Dec, 11:00 AM"
      );
      setGroupMeta({
        name: data.name || localMeta.name,
        exchangeTime: data.exchangeTime || localMeta.exchangeTime || "24 Dec, 11:00 AM",
        exchangePlace: data.exchangePlace || localMeta.exchangePlace || "",
        note: data.note || localMeta.note || "",
      });
      if (data.status === "drawn" && hasRevealed(session.groupCode, session.memberId)) {
        apiFetch("/my-assignment", { session })
          .then(setAssignment)
          .catch(() => setAssignment(null));
      } else {
        setAssignment(null);
      }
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
    setMyPrefs(loadMyPrefsPreview(session.groupCode, session.memberId));
    loadGroup();
  }, [session.memberId, session.groupCode]);

  function handleCopyInvite() {
    shareGroupInvite(group?.groupCode, group?.name);
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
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
      setInfo("Pair added — they won't be matched together.");
      await loadGroup();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleRemoveExclusion(a, b) {
    setError("");
    setInfo("");
    setBusy(true);
    try {
      await apiFetch("/exclusions", {
        method: "DELETE",
        session,
        body: { a, b },
      });
      setInfo("Excluded pair removed.");
      await loadGroup();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDraw() {
    setError("");
    setShowDrawModal(false);
    setMatchingAnim(true);
    setBusy(true);
    try {
      await Promise.all([
        apiFetch("/draw", { method: "POST", session }),
        new Promise((resolve) => setTimeout(resolve, 1900)),
      ]);
      await loadGroup();
      setMatchingAnim(false);
      onGoReveal();
    } catch (err) {
      setMatchingAnim(false);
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
  const isDroppedOut = Boolean(me && me.active === false);
  const revealedAlready =
    !isDroppedOut && group.status === "drawn" && hasRevealed(group.groupCode, session.memberId);
  const receiver = assignment?.receiver || null;
  const visibleMembers =
    revealedAlready && !showAllMembers && group.members.length > 2
      ? group.members.slice(0, 2)
      : group.members;
  const receiverClue = (() => {
    if (!receiver) return "Here's a clue, the choice is up to you!";
    const parts = [...(receiver.needs || []), ...(receiver.likes || [])];
    return parts.length > 0
      ? `I'd love something from ${parts.join(", ")}.`
      : "Here's a clue, the choice is up to you!";
  })();
  const ownNeeds = myPrefs?.needs?.length
    ? myPrefs.needs
    : [...(myPrefs?.favLabels || []), ...(myPrefs?.customNeed ? [myPrefs.customNeed] : [])];

  return (
    <div className="hub-wrap lobby-desktop-wrap" style={{ paddingBottom: 24 }}>
      <div className="csb-page-top">
        <CeilingSignboard compact />
      </div>
      <div className="santa-entry-top" style={{ marginBottom: 12 }}>
        <button className="circle-back" onClick={onBackHub} type="button" title="Back to My Groups">
          <Icon icon="lucide:arrow-left" width="18" />
        </button>
        <span style={{ color: "#fde68a", fontSize: "0.82rem", fontWeight: 700, letterSpacing: 0.6 }}>
          CODE: {group.groupCode}
        </span>
        <span style={{ width: 38 }} />
      </div>
      {error && <div className="alert-err">{error}</div>}
      {info && <div className="alert-info">{info}</div>}
      {isDroppedOut && (
        <div className="alert-err" style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Icon icon="lucide:user-x" width="18" />
          <span>
            You were removed from this group&apos;s Secret Santa draw, so you no longer have an assignment.
          </span>
        </div>
      )}

      <div className="lobby-desktop-grid">
        <div className="lobby-col-left">
      {/* Candy-Cane Group Card */}
      <div className="candy-card hub-card" style={{ position: "relative" }}>
        {isOrganizer && (
          <button
            className="card-edit-btn"
            type="button"
            onClick={() => setShowEditGroup(true)}
            title="Edit group details"
          >
            ✎
          </button>
        )}

        <div className="hub-card-name">{groupMeta.name || group.name}</div>
        <div className="hub-card-sub">
          {isOrganizer ? "CREATED BY YOU" : "SECRET SANTA GROUP"} • CODE: {group.groupCode}
        </div>

        <div className="card-meta-grid">
          <div className="card-meta-cell">
            <div className="card-meta-label">Exchange Time</div>
            <div className="card-meta-val">{groupMeta.exchangeTime || "24 Dec, 11:00 AM"}</div>
          </div>
          <div className="card-meta-cell card-meta-divider">
            <div className="card-meta-label">Your Gift Budget</div>
            {myPrefs?.budget ? (
              <button
                type="button"
                className="card-meta-link-plain"
                onClick={() => setShowPrefs(true)}
              >
                ₹{myPrefs.budget}
              </button>
            ) : (
              <button
                type="button"
                className="card-meta-link"
                onClick={() => setShowPrefs(true)}
              >
                ADD BUDGET
              </button>
            )}
          </div>
        </div>

        <div className="card-place-block">
          <div className="card-meta-label">Exchange Place</div>
          {groupMeta.exchangePlace ? (
            isOrganizer ? (
              <button
                type="button"
                className="card-meta-link-plain"
                onClick={() => setShowEditGroup(true)}
              >
                {groupMeta.exchangePlace}
              </button>
            ) : (
              <div className="card-meta-val">{groupMeta.exchangePlace}</div>
            )
          ) : isOrganizer ? (
            <button
              type="button"
              className="card-meta-link"
              onClick={() => setShowEditGroup(true)}
            >
              ADD PLACE
            </button>
          ) : (
            <div className="muted">Not set yet</div>
          )}
        </div>

        <ParchmentDivider />

        <div className="hub-stamp-row">
          <div className="postage-stamp">
            <div className="stamp-top">
              {isDroppedOut ? "STATUS" : group.status === "drawn" ? "EXCHANGE" : "NEED"}
            </div>
            <div className="stamp-num">
              {isDroppedOut ? (
                <Icon icon="lucide:user-x" width="22" />
              ) : group.status === "drawn" ? (
                <Icon icon="lucide:gift" width="22" />
              ) : (
                needMore
              )}
            </div>
            <div className="stamp-bot">
              {isDroppedOut ? "removed" : group.status === "drawn" ? "ready" : needMore === 0 ? "ready" : "more"}
            </div>
          </div>

          <div style={{ textAlign: "left" }}>
            <div className="hub-stamp-title">
              {isDroppedOut
                ? "Removed from draw"
                : group.status === "drawn"
                ? "Be the best Secret Santa"
                : needMore > 0
                ? "Invite more members"
                : "Ready to Match Santas!"}
            </div>
            <div className="muted">
              {isDroppedOut
                ? "You don't have a Secret Santa match in this group"
                : revealedAlready
                ? "It's time to choose the perfect gift"
                : group.status === "drawn"
                ? "Tap below to unfold your Secret Santa chit"
                : needMore > 0
                ? "You'll need at least 3 members to play"
                : "Everyone has joined — run the draw"}
            </div>
          </div>
        </div>

        {group.status === "drawn" ? null : needMore > 0 ? (
          <button className="btn btn-santa-primary btn-full" onClick={handleCopyInvite} type="button">
            {copied ? `✓ Copied Code (${group.groupCode})` : "Invite members"}
          </button>
        ) : isOrganizer ? (
          <button
            className="btn btn-santa-primary btn-full"
            onClick={() => setShowDrawModal(true)}
            disabled={busy}
            type="button"
          >
            Match Santas
          </button>
        ) : (
          <div className="muted" style={{ fontWeight: 600 }}>
            Waiting for Admin to match Santas...
          </div>
        )}
      </div>

      {/* Post-Reveal Assigned Santa Card (never goes back to bowl!) */}
      {revealedAlready && receiver && (
        <div className="santa-assigned-card">
          <div className="sac-kicker">YOU&apos;RE THE SANTA FOR</div>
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
            <div className="ornament-big sac-ornament">
              {receiver.nickname[0]?.toUpperCase()}
            </div>
          </div>
          <div className="sac-name">{receiver.nickname}</div>
          <div className="sac-note-label">
            {receiver.nickname.toUpperCase()} LEFT A NOTE FOR YOU
          </div>
          <div className="sac-note-box">
            <div>Dear Santa,</div>
            <div>{receiverClue}</div>
          </div>
        </div>
      )}

      </div>

        <div className="lobby-col-right">
      {/* Group Members */}
      <div className="lobby-dark-section">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
          <h3 style={{ margin: 0, color: "#fef3c7", fontFamily: "Georgia, serif" }}>
            Group members ({group.members.length})
          </h3>
          {group.status === "open" && (
            <button className="btn btn-outline" onClick={handleCopyInvite} type="button">
              {copied ? "✓ Copied" : "+ Invite"}
            </button>
          )}
        </div>

        <div className="lobby-members-box">
          {visibleMembers.map((m) => (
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
          {revealedAlready && group.members.length > 2 && (
            <button
              type="button"
              className="members-toggle-row"
              onClick={() => setShowAllMembers((v) => !v)}
            >
              {showAllMembers ? "Show fewer members" : "View all members"}
              <Icon icon={showAllMembers ? "lucide:chevron-up" : "lucide:chevron-down"} width="16" />
            </button>
          )}
        </div>
      </div>

      {/* Your Preferences: Envelope OR 3-state folded "Dear Santa" note */}
      <div style={{ marginBottom: 18 }}>
          {myPrefs ? (
            <div>
              <div className="prefs-note-header">
                <div>
                  <div className="prefs-note-heading">Your preferences</div>
                  <div style={{ fontSize: "0.78rem", color: "#9ca3af" }}>
                    To help your Santa pick the perfect gift
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setShowPrefs(true)}
                  style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
                >
                  <Icon icon="lucide:pencil" width="14" /> Edit
                </button>
              </div>

              <div className="dear-santa-note">
                {!(ownNeeds.length || myPrefs.favorites?.length || myPrefs.note) ? (
                  <div className="dsn-salute">
                    Dear Santa, I want my gift to be delivered at...
                  </div>
                ) : (
                  <>
                    <div className="dsn-salute">Dear Santa,</div>
                    {ownNeeds.length > 0 && (
                      <div className="dsn-line">
                        Needs: {" "}
                        <span className="dsn-highlight">
                          {ownNeeds.join(", ").toLowerCase()}
                        </span>
                      </div>
                    )}
                    {myPrefs.favorites?.length > 0 && (
                      <div className="dsn-line">Favorites: {myPrefs.favorites.join(", ")}</div>
                    )}
                    {myPrefs.note && <div className="dsn-line">{myPrefs.note}</div>}
                    <div className="dsn-divider" />
                  </>
                )}

                <div className="dsn-addr">
                  <Icon icon="lucide:map-pin" width="16" style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>Deliver to: {myPrefs.addressPreview}</span>
                </div>
                <div className="dsn-curl" aria-hidden="true" />
              </div>
            </div>
          ) : (
            <button
              type="button"
              className="envelope-card"
              onClick={() => setShowPrefs(true)}
            >
              <Icon icon="lucide:mail" width="26" color="#fde68a" style={{ flexShrink: 0 }} />
              <div style={{ textAlign: "left", flex: 1 }}>
                <div style={{ fontWeight: 700, color: "#fef3c7", fontSize: "1rem" }}>
                  {me?.profileComplete ? "Edit your preferences" : "Add your preferences"}
                </div>
                <div style={{ fontSize: "0.82rem", color: "#d1d5db" }}>
                  Help your Santa pick the perfect gift for you (address stays hidden)
                </div>
              </div>
              <span style={{ color: "#fde68a", fontWeight: 800 }}>&gt;</span>
            </button>
          )}

          {showPrefs && (
            <PreferencesSheet
              session={session}
              profile={myProfile}
              onClose={() => setShowPrefs(false)}
              onSaved={(preview) => {
                setMyPrefs(preview);
                setMyProfile({
                  budget: preview.budget,
                  needs: preview.needs || [],
                  likes: preview.likes || [],
                  address: preview.address || {},
                  profileComplete: true,
                });
                setShowPrefs(false);
                setInfo("Preferences saved! Your address & phone stay hidden from your Santa.");
                loadGroup();
              }}
            />
          )}
        </div>

      {/* Organizer Controls */}
      {isOrganizer && group.status === "open" && (
        <div className="lobby-dark-section">
          <div style={{ color: "#fde68a", fontWeight: 700, marginBottom: 4 }}>
            Keep These Pairs Apart (Optional)
          </div>
          <div style={{ fontSize: "0.78rem", color: "#9ca3af", marginBottom: 10 }}>
            Selected friends won&apos;t be matched with each other (e.g. couples or siblings).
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
                <span className="tag tag-wait" key={idx} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  {nameById[a] || a} &amp; {nameById[b] || b}
                  <button
                    type="button"
                    onClick={() => handleRemoveExclusion(a, b)}
                    disabled={busy}
                    title="Remove pair"
                    style={{
                      background: "none",
                      border: "none",
                      color: "#991b1b",
                      fontWeight: 900,
                      cursor: "pointer",
                      padding: "0 2px",
                    }}
                  >
                    ×
                  </button>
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
            <Icon icon="lucide:sparkles" width="17" /> Match Santas
          </button>
        </div>
      )}

      {isOrganizer && group.status === "drawn" && (
        <div className="lobby-dark-section">
          <div style={{ color: "#fde68a", fontWeight: 700, marginBottom: 4, display: "flex", alignItems: "center", gap: 6 }}>
            <Icon icon="lucide:refresh-cw" width="16" /> Simulate Late Dropout (Minimal Repair)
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

      {/* Edit Group Details & Delete Group */}
      {isOrganizer && (
        <button
          className="lobby-action-row"
          onClick={() => setShowEditGroup(true)}
          disabled={busy}
          type="button"
        >
          <span className="lobby-action-label">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z" />
            </svg>
            Edit group details
          </span>
          <span>&gt;</span>
        </button>
      )}

      <button className="delete-group-row" onClick={handleDeleteGroup} disabled={busy} type="button">
        <span className="lobby-action-label">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 6h18" />
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
            <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
            <line x1="10" y1="11" x2="10" y2="17" />
            <line x1="14" y1="11" x2="14" y2="17" />
          </svg>
          Delete group
        </span>
        <span>&gt;</span>
      </button>

      {/* Bottom-most CTA */}
      <div className="lobby-sticky-cta">
        {isDroppedOut ? (
          <button
            className="btn btn-green btn-full"
            onClick={onBackHub}
            type="button"
          >
            ← Back to My Groups
          </button>
        ) : group.status === "drawn" ? (
          <button
            className="btn btn-santa-primary btn-full"
            onClick={revealedAlready ? onGoShop : onGoReveal}
            type="button"
          >
            {revealedAlready ? "Buy gift now" : "Reveal your Santa"}
          </button>
        ) : (
          <button className="btn btn-santa-primary btn-full" onClick={handleCopyInvite} type="button">
            {copied ? `✓ Invite Copied (Code: ${group.groupCode})` : "Invite members"}
          </button>
        )}
      </div>
        </div>
      </div>

      {/* Edit Group Details Modal */}
      {showEditGroup && (
        <EditGroupSheet
          groupCode={group.groupCode}
          initialMeta={{ ...groupMeta, name: groupMeta.name || group.name }}
          onClose={() => setShowEditGroup(false)}
          onSave={async (nextMeta) => {
            setBusy(true);
            try {
              await apiFetch("/group", {
                method: "PUT",
                session,
                body: {
                  name: nextMeta.name,
                  exchangeTime: nextMeta.exchangeTime,
                  exchangePlace: nextMeta.exchangePlace,
                  note: nextMeta.note,
                },
              });
              setGroupMeta(nextMeta);
              setShowEditGroup(false);
              setInfo("Group details saved for everyone!");
              await loadGroup();
            } catch (err) {
              setError(err.message);
            } finally {
              setBusy(false);
            }
          }}
        />
      )}

      {/* Step 1: "Make sure everyone's in!" Confirmation Modal */}
      {showDrawModal && (
        <div className="draw-backdrop" onClick={() => setShowDrawModal(false)}>
          <div className="draw-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="bowl-float-wrap">
              <img src="/assets/golden-bowl.jpg" alt="Santa's bowl" className="bowl-float-img" />
            </div>
            <h2 style={{ color: "#fef3c7", fontFamily: "Georgia, serif", fontSize: "1.6rem", margin: "0 0 8px" }}>
              Make sure everyone&apos;s in!
            </h2>
            <p style={{ color: "#d1d5db", fontSize: "0.94rem", margin: "0 auto", maxWidth: 280 }}>
              Once names are drawn, no more members can join
            </p>

            <div className="members-capsule">
              <span className="mini-avatar-stack">
                {group.members.filter((m) => m.active).slice(0, 3).map((m, idx) => (
                  <span
                    key={m.id}
                    className="mini-av-item"
                    style={{ background: ["#991b1b", "#14533c", "#a16207"][idx % 3] }}
                  >
                    {m.nickname[0]?.toUpperCase()}
                  </span>
                ))}
              </span>
              <span>
                {activeCount} members joined {groupMeta.name || group.name}
              </span>
            </div>

            <button
              className="btn btn-santa-primary btn-full"
              onClick={handleDraw}
              disabled={busy}
              type="button"
            >
              Yes, Match Santas
            </button>
            <button
              className="btn-link-gold"
              style={{ display: "block", margin: "16px auto 0" }}
              onClick={() => setShowDrawModal(false)}
              type="button"
            >
              Not Yet
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Matching Santas Loading Overlay */}
      {matchingAnim && (
        <div className="matching-overlay">
          <img src="/assets/golden-bowl.jpg" alt="Matching Santas" className="matching-bowl-img" />
          <h2 style={{ color: "#fef3c7", fontFamily: "Georgia, serif", fontSize: "1.8rem", margin: "0 0 6px" }}>
            Matching Santas....
          </h2>
          <p style={{ color: "#d1d5db", margin: 0 }}>Finding a Santa for everyone</p>
          <div className="gold-loader-track">
            <div className="gold-loader-fill" />
          </div>
          <p style={{ color: "#9ca3af", fontSize: "0.86rem" }}>
            This only takes few seconds
          </p>
        </div>
      )}
    </div>
  );
}
