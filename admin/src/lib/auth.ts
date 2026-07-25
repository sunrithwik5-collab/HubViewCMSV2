// ─── Auth Helper ────────────────────────────────────────────────────────────
// Client-side JWT storage + login/logout for the admin app. Kept separate
// from lib/api.ts (which is the generic REST client) so auth concerns —
// token persistence, the logged-in user, redirect-on-401 — live in one
// place.

import { BACKEND_URL, AUTH_TOKEN_KEY } from "./api";

const TOKEN_KEY = AUTH_TOKEN_KEY;
const USER_KEY = "hubview_user";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser(): AuthUser | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

function setSession(token: string, user: AuthUser) {
  window.localStorage.setItem(TOKEN_KEY, token);
  window.localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(USER_KEY);
}

export function isAuthenticated(): boolean {
  return !!getToken();
}

interface LoginResponse {
  success: boolean;
  token: string;
  user: AuthUser;
  error?: string;
}

/** Calls POST /api/auth/login and, on success, persists the session. */
export async function login(email: string, password: string): Promise<AuthUser> {
  const res = await fetch(`${BACKEND_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  const body: LoginResponse = await res.json().catch(() => ({
    success: false,
    error: "Unexpected server response",
  } as LoginResponse));

  if (!res.ok || !body.success) {
    throw new Error(body.error || "Login failed");
  }

  setSession(body.token, body.user);
  return body.user;
}

/** Clears the session. Does not call the backend — logout is purely client-side. */
export function logout() {
  clearSession();
}
