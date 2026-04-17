import Constants from "expo-constants";

const API_URL =
  process.env.EXPO_PUBLIC_API_URL ||
  (Constants.expoConfig?.extra?.apiUrl as string | undefined) ||
  "http://localhost:4000";

export type ApiError = { status: number; message: string };

export type RequestOptions = RequestInit & { token?: string | null };

export async function apiFetch<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (options.token) {
    headers.set("Authorization", `Bearer ${options.token}`);
  }

  const res = await fetch(`${API_URL}${path}`, { ...options, headers });
  const text = await res.text();
  const data = text ? safeJson(text) : null;
  if (!res.ok) {
    const message = (data && (data.error || data.message)) || `HTTP ${res.status}`;
    const err: ApiError = { status: res.status, message };
    throw err;
  }
  return data as T;
}

function safeJson(text: string) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export const api = {
  auth: {
    register: (body: { email: string; password: string; displayName?: string }) =>
      apiFetch<{ token: string; user: AppUser }>("/auth/register", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    login: (body: { email: string; password: string }) =>
      apiFetch<{ token: string; user: AppUser }>("/auth/login", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    me: (token: string) => apiFetch<{ user: AppUser }>("/auth/me", { token }),
    logout: (token: string) =>
      apiFetch<void>("/auth/logout", { method: "POST", token }),
  },
  analytics: {
    overview: (token: string, days = 30) =>
      apiFetch<OverviewResponse>(`/analytics/overview?days=${days}`, { token }),
    byCategory: (token: string, days = 30) =>
      apiFetch<BucketResponse>(`/analytics/by-category?days=${days}`, { token }),
    byChannel: (token: string, days = 30) =>
      apiFetch<BucketResponse>(`/analytics/by-channel?days=${days}`, { token }),
  },
  events: {
    list: (token: string, limit = 50) =>
      apiFetch<EventsResponse>(`/events?limit=${limit}`, { token }),
  },
  integrations: {
    list: (token: string) =>
      apiFetch<{ data: Integration[] }>("/integrations", { token }),
    upsert: (token: string, body: { provider: string; apiKey: string }) =>
      apiFetch<void>("/integrations", {
        method: "POST",
        body: JSON.stringify(body),
        token,
      }),
    remove: (token: string, provider: string) =>
      apiFetch<void>(`/integrations/${encodeURIComponent(provider)}`, {
        method: "DELETE",
        token,
      }),
  },
};

export type AppUser = {
  id: number;
  email: string;
  display_name: string;
  role: "user" | "admin";
};

export type OverviewResponse = {
  range: { days: number };
  summary: {
    event_count: number;
    revenue_cents: number;
    active_days: number;
    avg_order_cents: number;
  };
  series: { day: string; eventCount: number; revenueCents: number }[];
};

export type BucketResponse = {
  range: { days: number };
  data: { category?: string; channel?: string; event_count: number; revenue_cents: number }[];
};

export type EventsResponse = {
  data: {
    id: number;
    occurredAt: string;
    category: string;
    channel: string;
    amountCents: number;
    currency: string;
    customerEmailMasked: string | null;
    metadata: Record<string, unknown> | null;
  }[];
  limit: number;
  offset: number;
};

export type Integration = {
  id: number;
  provider: string;
  status: "connected" | "disconnected" | "error";
  last_synced_at: string | null;
};
