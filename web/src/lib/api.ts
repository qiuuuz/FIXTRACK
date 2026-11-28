import type {
  AuthResponse,
  GalleryPhoto,
  Health,
  Report,
  ReportCreatePayload,
  ReportDetail,
  ReportListResponse,
  ReportPatchPayload,
} from "./types";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

const BASE = import.meta.env.VITE_API_BASE ?? "";
let csrfToken: string | null = null;

export function setCsrfToken(token: string | null): void {
  csrfToken = token;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  const headers = new Headers(init?.headers);
  if (init?.body && !(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const method = (init?.method ?? "GET").toUpperCase();
  if (!["GET", "HEAD", "OPTIONS"].includes(method) && csrfToken) {
    headers.set("X-CSRF-Token", csrfToken);
  }

  try {
    response = await fetch(`${BASE}${path}`, {
      ...init,
      headers,
      credentials: "include",
    });
  } catch {
    throw new ApiError("API tidak dapat dijangkau. Periksa apakah backend berjalan.", 0, "NETWORK_ERROR");
  }

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as {
      error?: string;
      message?: string;
      detail?: string;
    } | null;
    throw new ApiError(
      payload?.message ?? payload?.detail ?? `Permintaan gagal (${response.status})`,
      response.status,
      payload?.error ?? "HTTP_ERROR",
    );
  }
  return (await response.json()) as T;
}

export interface ReportFilters {
  search: string;
  status: string;
  category: string;
  priorityOnly: boolean;
}

export const api = {
  auth: {
    register: (payload: { email: string; full_name: string; password: string }) =>
      request<AuthResponse>("/api/auth/register", { method: "POST", body: JSON.stringify(payload) }),
    login: (payload: { email: string; password: string }) =>
      request<AuthResponse>("/api/auth/login", { method: "POST", body: JSON.stringify(payload) }),
    current: () => request<AuthResponse>("/api/auth/me"),
    logout: () => request<{ ok: boolean }>("/api/auth/logout", { method: "POST" }),
  },
  health: () => request<Health>("/api/health"),
  reports: (filters: ReportFilters) => {
    const params = new URLSearchParams();
    if (filters.search) params.set("search", filters.search);
    if (filters.status !== "all") params.set("status", filters.status);
    if (filters.category !== "all") params.set("category", filters.category);
    if (filters.priorityOnly) params.set("priority_only", "true");
    const query = params.size ? `?${params.toString()}` : "";
    return request<ReportListResponse>(`/api/reports${query}`);
  },
  createReport: (payload: ReportCreatePayload) => {
    const body = new FormData();
    body.set("title", payload.title);
    body.set("category", payload.category);
    body.set("location", payload.location);
    body.set("description", payload.description);
    if (payload.photo) body.set("photo", payload.photo);
    return request<Report>("/api/reports", { method: "POST", body });
  },
  gallery: () => request<GalleryPhoto[]>("/api/gallery"),
  photoUrl: (path: string) => `${BASE}${path}`,
  report: (id: number) => request<ReportDetail>(`/api/reports/${id}`),
  patchReport: (id: number, payload: ReportPatchPayload) =>
    request<ReportDetail>(`/api/reports/${id}/status`, { method: "PATCH", body: JSON.stringify(payload) }),
};
