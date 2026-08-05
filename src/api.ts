import type {
  DayPlan,
  TripItem,
  AuthResponse,
  Trip,
  TripInvite,
  AuditLogEntry,
} from "./types";

const BASE = (import.meta.env.VITE_API_URL ?? "http://localhost:3005") + "/api";

let unauthorizedHandler: (() => void) | null = null;

// Module-level trips cache so route beforeLoad guards can validate $tripId synchronously
let tripsCache: Trip[] | null = null;
export function getCachedTrips(): Trip[] | null {
  return tripsCache;
}
export function clearTripsCache(): void {
  tripsCache = null;
}

export function setUnauthorizedHandler(fn: () => void) {
  unauthorizedHandler = fn;
}

function getToken(): string | null {
  return localStorage.getItem("tripflow_token");
}

function authHeaders(): Record<string, string> {
  const token = getToken();
  return token
    ? { "Content-Type": "application/json", Authorization: `Bearer ${token}` }
    : { "Content-Type": "application/json" };
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (res.status === 401) {
    unauthorizedHandler?.();
    throw new Error("Unauthorized");
  }
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error ?? res.statusText);
  }
  return res.json();
}

// --- Auth ---

export async function generateResetLink(
  email: string,
): Promise<{ token: string; resetUrl: string }> {
  const res = await fetch(`${BASE}/admin/reset-link`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ email }),
  });
  return handleResponse<{ token: string; resetUrl: string }>(res);
}

export async function resetPassword(
  token: string,
  newPassword: string,
): Promise<void> {
  const res = await fetch(`${BASE}/auth/reset-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token, newPassword }),
  });
  await handleResponse<{ ok: boolean }>(res);
}

export async function register(
  email: string,
  password: string,
): Promise<AuthResponse> {
  const res = await fetch(`${BASE}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  return handleResponse<AuthResponse>(res);
}

export async function login(
  email: string,
  password: string,
): Promise<AuthResponse> {
  const res = await fetch(`${BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  return handleResponse<AuthResponse>(res);
}

// --- Trips ---

export async function fetchTrips(): Promise<Trip[]> {
  const res = await fetch(`${BASE}/trips`, { headers: authHeaders() });
  const trips = await handleResponse<Trip[]>(res);
  tripsCache = trips;
  return trips;
}

export async function createTrip(name: string): Promise<Trip> {
  const res = await fetch(`${BASE}/trips`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ name }),
  });
  return handleResponse<Trip>(res);
}

export async function deleteTrip(tripId: string): Promise<void> {
  const res = await fetch(`${BASE}/trips/${tripId}`, {
    method: "DELETE",
    headers: authHeaders(),
  });
  await handleResponse<{ ok: boolean }>(res);
}

// --- Days ---

export async function fetchDays(tripId: string): Promise<DayPlan[]> {
  const res = await fetch(`${BASE}/trips/${tripId}/days`, {
    headers: authHeaders(),
  });
  return handleResponse<DayPlan[]>(res);
}

export async function createDay(
  tripId: string,
  date: string,
): Promise<DayPlan> {
  const res = await fetch(`${BASE}/trips/${tripId}/days`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ date }),
  });
  return handleResponse<DayPlan>(res);
}

export async function deleteDay(tripId: string, id: string): Promise<void> {
  const res = await fetch(`${BASE}/trips/${tripId}/days/${id}`, {
    method: "DELETE",
    headers: authHeaders(),
  });
  await handleResponse<{ ok: boolean }>(res);
}

// --- Items ---

export async function createItem(
  tripId: string,
  dayId: string,
  item: TripItem,
): Promise<TripItem> {
  const res = await fetch(`${BASE}/trips/${tripId}/days/${dayId}/items`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(item),
  });
  return handleResponse<TripItem>(res);
}

export async function updateItem(
  tripId: string,
  dayId: string,
  id: string,
  patch: Partial<TripItem>,
): Promise<void> {
  const res = await fetch(`${BASE}/trips/${tripId}/days/${dayId}/items/${id}`, {
    method: "PUT",
    headers: authHeaders(),
    body: JSON.stringify(patch),
  });
  await handleResponse<{ ok: boolean }>(res);
}

export async function reorderItems(
  tripId: string,
  dayId: string,
  itemIds: string[],
): Promise<void> {
  const res = await fetch(`${BASE}/trips/${tripId}/days/${dayId}/items`, {
    method: "PUT",
    headers: authHeaders(),
    body: JSON.stringify({ itemIds }),
  });
  await handleResponse<{ ok: boolean }>(res);
}

export async function deleteItem(
  tripId: string,
  dayId: string,
  id: string,
): Promise<void> {
  const res = await fetch(`${BASE}/trips/${tripId}/days/${dayId}/items/${id}`, {
    method: "DELETE",
    headers: authHeaders(),
  });
  await handleResponse<{ ok: boolean }>(res);
}

export async function moveItemToDay(
  tripId: string,
  itemId: string,
  fromDayId: string,
  toDayId: string,
  toItemIds: string[],
): Promise<void> {
  const res = await fetch(`${BASE}/trips/${tripId}/items/${itemId}/move`, {
    method: "PUT",
    headers: authHeaders(),
    body: JSON.stringify({ fromDayId, toDayId, toItemIds }),
  });
  await handleResponse<{ ok: boolean }>(res);
}

// --- Utilities ---

export async function resolveUrl(shortUrl: string): Promise<string> {
  const res = await fetch(
    `${BASE}/resolve-url?url=${encodeURIComponent(shortUrl)}`,
    {
      headers: authHeaders(),
    },
  );
  const data = await handleResponse<{ url: string }>(res);
  return data.url;
}

export interface AmapResolution {
  poiId: string;
  latitude: number;
  longitude: number;
  name: string;
  address: string;
  postcode: string;
}

export async function resolveAmapUrl(mapUrl: string): Promise<AmapResolution> {
  const res = await fetch(
    `${BASE}/resolve-amap-url?url=${encodeURIComponent(mapUrl)}`,
    { headers: authHeaders() },
  );
  return handleResponse<AmapResolution>(res);
}

// --- Import / Export ---

export async function exportTripToCSV(tripId: string): Promise<void> {
  const token = localStorage.getItem("tripflow_token");
  const res = await fetch(`${BASE}/trips/${tripId}/export-csv`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new Error("Export failed");
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `trip-${tripId}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function importTripFromCSV(
  tripId: string,
  file: File,
): Promise<{ ok: boolean; daysCreated: number }> {
  const token = localStorage.getItem("tripflow_token");
  const formData = new FormData();
  formData.append("file", file);
  const res = await fetch(`${BASE}/trips/${tripId}/import-csv`, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData,
  });
  return handleResponse<{ ok: boolean; daysCreated: number }>(res);
}

// --- Invites ---

export async function fetchTripInvites(tripId: string): Promise<TripInvite[]> {
  const res = await fetch(`${BASE}/trips/${tripId}/invites`, {
    headers: authHeaders(),
  });
  return handleResponse<TripInvite[]>(res);
}

export async function createInvite(
  tripId: string,
  email: string,
  role: "viewer" | "collaborator",
): Promise<TripInvite> {
  const res = await fetch(`${BASE}/trips/${tripId}/invites`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ email, role }),
  });
  return handleResponse<TripInvite>(res);
}

export async function revokeInvite(
  tripId: string,
  inviteId: string,
): Promise<void> {
  const res = await fetch(`${BASE}/trips/${tripId}/invites/${inviteId}`, {
    method: "DELETE",
    headers: authHeaders(),
  });
  await handleResponse<{ ok: boolean }>(res);
}

export async function fetchMyInvites(): Promise<TripInvite[]> {
  const res = await fetch(`${BASE}/invites`, { headers: authHeaders() });
  return handleResponse<TripInvite[]>(res);
}

export async function respondToInvite(
  inviteId: string,
  action: "accept" | "decline",
): Promise<void> {
  const res = await fetch(`${BASE}/invites/${inviteId}`, {
    method: "PATCH",
    headers: authHeaders(),
    body: JSON.stringify({ action }),
  });
  await handleResponse<{ ok: boolean }>(res);
}

// --- Audit Log ---

export async function fetchAuditLog(tripId: string): Promise<AuditLogEntry[]> {
  const res = await fetch(`${BASE}/trips/${tripId}/audit`, {
    headers: authHeaders(),
  });
  return handleResponse<AuditLogEntry[]>(res);
}
