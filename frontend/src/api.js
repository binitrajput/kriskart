/**
 * Tiny API client for KrisKart backend.
 * Reads VITE_API_URL from frontend/.env and stores active + saved sessions in localStorage.
 */

const API_URL = (
  import.meta.env.VITE_API_URL || "https://ugzat1sbqc.execute-api.ap-south-1.amazonaws.com"
).replace(/\/$/, "");
const ACTIVE_KEY = "kriskart_session";
const SAVED_KEY = "kriskart_sessions";

export function getSession() {
  try {
    return JSON.parse(localStorage.getItem(ACTIVE_KEY) || "null");
  } catch {
    return null;
  }
}

export function getSavedSessions() {
  try {
    return JSON.parse(localStorage.getItem(SAVED_KEY) || "[]");
  } catch {
    return [];
  }
}

export function saveSession(session) {
  const existing = getSavedSessions().find(
    (s) => s.groupCode === session.groupCode && s.memberId === session.memberId
  );
  const demoMembers =
    Array.isArray(session.demoMembers) && session.demoMembers.length > 0
      ? session.demoMembers
      : Array.isArray(existing?.demoMembers) && existing.demoMembers.length > 0
      ? existing.demoMembers
      : undefined;
  const fullSession = demoMembers ? { ...session, demoMembers } : { ...session };
  localStorage.setItem(ACTIVE_KEY, JSON.stringify(fullSession));
  const list = getSavedSessions().filter(
    (s) => !(s.groupCode === session.groupCode && s.memberId === session.memberId)
  );
  list.unshift({
    groupCode: session.groupCode,
    memberId: session.memberId,
    token: session.token,
    nickname: session.nickname,
    isOrganizer: Boolean(session.isOrganizer),
    ...(demoMembers ? { demoMembers } : {}),
  });
  localStorage.setItem(SAVED_KEY, JSON.stringify(list.slice(0, 30)));
}

export function clearSession() {
  localStorage.removeItem(ACTIVE_KEY);
}

export async function apiFetch(path, { method = "GET", body, session } = {}) {
  const s = session || getSession();
  const headers = { "Content-Type": "application/json" };
  if (s?.token) headers["X-Member-Token"] = s.token;
  if (s?.groupCode) headers["X-Group-Code"] = s.groupCode;

  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export function removeSavedGroup(groupCode) {
  const code = (groupCode || "").toUpperCase();
  const next = getSavedSessions().filter((s) => s.groupCode !== code);
  localStorage.setItem(SAVED_KEY, JSON.stringify(next));
  const active = getSession();
  if (active?.groupCode === code) {
    localStorage.removeItem(ACTIVE_KEY);
  }
}

export function hasRevealed(groupCode, memberId) {
  if (!groupCode || !memberId) return false;
  try {
    return localStorage.getItem(`kriskart_revealed_${groupCode.toUpperCase()}_${memberId}`) === "1";
  } catch {
    return false;
  }
}

export function markRevealed(groupCode, memberId) {
  if (!groupCode || !memberId) return;
  try {
    localStorage.setItem(`kriskart_revealed_${groupCode.toUpperCase()}_${memberId}`, "1");
  } catch {}
}

export function loadSantaCart(groupCode, memberId) {
  if (!groupCode || !memberId) return {};
  try {
    const raw = JSON.parse(
      localStorage.getItem(`kriskart_cart_${groupCode.toUpperCase()}_${memberId}`) || "{}"
    );
    return raw && typeof raw === "object" ? raw : {};
  } catch {
    return {};
  }
}

export function saveSantaCart(groupCode, memberId, cartObj) {
  if (!groupCode || !memberId) return;
  try {
    localStorage.setItem(
      `kriskart_cart_${groupCode.toUpperCase()}_${memberId}`,
      JSON.stringify(cartObj || {})
    );
  } catch {}
}

export function clearSantaCart(groupCode, memberId) {
  if (!groupCode || !memberId) return;
  try {
    localStorage.removeItem(`kriskart_cart_${groupCode.toUpperCase()}_${memberId}`);
  } catch {}
}
