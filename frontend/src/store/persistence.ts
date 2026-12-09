import type { User } from "../shared/types";


const USER_KEY = 'refera.user.v1';

/**
 * The session itself lives in an httpOnly cookie the API sets, so it survives
 * reloads and browser restarts (when "Keep me signed in" is checked). We cache
 * only the public profile here so the navbar/profile render instantly on load
 * before /auth/me confirms the session.
 */
export function loadPersistedUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function persistUser(user: User | null) {
  try {
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    // Storage can be unavailable (private mode, quota); the cookie still works.
  }
}

export function clearPersistedUser() {
  try {
    localStorage.removeItem(USER_KEY);
  } catch {
    // ignore
  }
}
