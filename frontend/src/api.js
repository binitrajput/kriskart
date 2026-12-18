/**
 * Tiny API client for KrisKart backend.
 * Reads VITE_API_URL from frontend/.env and attaches member auth headers from localStorage.
 */

const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

export function getSession() {
  try {
    return JSON.parse(localStorage.getItem("kriskart_session") || "null");
  } catch {
    return null;
  }
}

export function saveSession(session) {
  localStorage.setItem("kriskart_session", JSON.stringify(session));
}

export function clearSession() {
  localStorage.removeItem("kriskart_session");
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
