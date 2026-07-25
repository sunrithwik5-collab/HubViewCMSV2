// Central API client for all REST calls to the HubView backend
export const BACKEND_URL = 'http://localhost:3000';

// Shared with lib/auth.ts (kept here, not there, so this file has no
// dependency on auth.ts and there's no import cycle between the two).
export const AUTH_TOKEN_KEY = 'hubview_token';

function getAuthHeader(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  const token = window.localStorage.getItem(AUTH_TOKEN_KEY);
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BACKEND_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
    ...options,
  });
  if (res.status === 401) {
    // Token missing/invalid/expired — clear the stale session and send the
    // user back to the login page rather than showing a confusing error.
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(AUTH_TOKEN_KEY);
      window.localStorage.removeItem('hubview_user');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    throw new Error('Session expired, please log in again');
  }
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || res.statusText);
  }
  return res.json();
}

// ── Media ──────────────────────────────────────────────────────────────────
export interface MediaItem {
  id: string;
  filename: string;
  originalName: string;
  name: string;
  size: number;
  sizeFormatted: string;
  uploadedAt: string;
  url: string;
}

export const media = {
  list: () => request<MediaItem[]>('/api/media'),

  upload: async (file: File, onProgress?: (pct: number) => void): Promise<MediaItem> => {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();

    xhr.open("POST", `${BACKEND_URL}/api/media/upload`);

    // Attach JWT token
    const token = window.localStorage.getItem(AUTH_TOKEN_KEY);
    if (token) {
      xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    }

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress(Math.round((e.loaded / e.total) * 100));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(JSON.parse(xhr.responseText));
      } else {
        reject(new Error(JSON.parse(xhr.responseText)?.error || "Upload failed"));
      }
    };

    xhr.onerror = () => reject(new Error("Network error during upload"));

    const form = new FormData();
    form.append("video", file);

    xhr.send(form);
  });
},

  rename: (id: string, name: string) =>
    request<MediaItem>(`/api/media/${id}`, { method: 'PATCH', body: JSON.stringify({ name }) }),

  delete: (id: string) =>
    request<{ success: boolean }>(`/api/media/${id}`, { method: 'DELETE' }),
};

// ── Playlists ──────────────────────────────────────────────────────────────
export interface PlaylistTrack {
  id: string;
  mediaId: string;
  name: string;
  url: string;
  filename: string;
}

export interface Playlist {
  id: string;
  name: string;
  desc: string;
  tracks: PlaylistTrack[];
  active: boolean;
  createdAt: string;
}

export const playlists = {
  list: () => request<Playlist[]>('/api/playlists'),
  create: (name: string, desc: string) =>
    request<Playlist>('/api/playlists', { method: 'POST', body: JSON.stringify({ name, desc }) }),
  update: (id: string, data: Partial<Pick<Playlist, 'name' | 'desc' | 'tracks' | 'active'>>) =>
    request<Playlist>(`/api/playlists/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  delete: (id: string) =>
    request<{ success: boolean }>(`/api/playlists/${id}`, { method: 'DELETE' }),
  setActive: (id: string) =>
    request<Playlist>(`/api/playlists/${id}`, { method: 'PATCH', body: JSON.stringify({ active: true }) }),
};

// ── Settings ───────────────────────────────────────────────────────────────
export interface Settings {
  hospitalName: string;
  address: string;
  phone: string;
  emergency: string;
  language: string;
  timezone: string;
}

export const settings = {
  get: () => request<Settings>('/api/settings'),
  update: (data: Partial<Settings>) =>
    request<Settings>('/api/settings', { method: 'PATCH', body: JSON.stringify(data) }),
};

// ── TV State ───────────────────────────────────────────────────────────────
export const tv = {
  getState: () =>
    request<{
      playing: boolean;
      muted: boolean;
      currentVideo: string | null;
      currentPlaylistId: string | null;
      emergency: { active: boolean; code: string | null };
      announcement: { active: boolean; title: string; content: string };
    }>('/api/tv/state'),
};

// ── Announcement ───────────────────────────────────────────────────────────
export const announcement = {
  get: () =>
    request<{
      active: boolean;
      title: string;
      content: string;
      type: string;
    }>("/api/announcement"),

  publish: (title: string, content: string, type: string) =>
    request("/api/announcement/publish", {
      method: "POST",
      body: JSON.stringify({ title, content, type }),
    }),

  clear: () =>
    request("/api/announcement/clear", {
      method: "POST",
    }),
};

// ── Emergency ──────────────────────────────────────────────────────────────
export const emergency = {
  start: (code: string, triggeredBy = 'Admin') =>
    request<{ active: boolean; code: string; startTime: string; triggeredBy: string }>(
      '/api/emergency/start',
      { method: 'POST', body: JSON.stringify({ code, triggeredBy }) }
    ),
  cancel: () => request<{ success: boolean }>('/api/emergency/cancel', { method: 'POST' }),
};
