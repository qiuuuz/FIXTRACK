export type ReportStatus = "reported" | "reviewed" | "in_progress" | "done" | "follow_up";

export const STATUS_META: Record<ReportStatus, { label: string; short: string }> = {
  reported: { label: "Dilaporkan", short: "Dilaporkan" },
  reviewed: { label: "Ditinjau", short: "Ditinjau" },
  in_progress: { label: "Ditangani", short: "Ditangani" },
  done: { label: "Selesai", short: "Selesai" },
  follow_up: { label: "Perlu tindak lanjut", short: "Tindak lanjut" },
};

export const STATUS_OPTIONS = Object.entries(STATUS_META).map(([value, meta]) => ({
  value: value as ReportStatus,
  label: meta.label,
}));

export const CATEGORIES = [
  "Jalan & Trotoar",
  "Penerangan jalan",
  "Drainase",
  "Kebersihan",
  "Taman & Ruang Publik",
  "Aksesibilitas",
  "Fasilitas umum",
  "Lainnya",
] as const;

export interface AuthUser {
  id: number;
  email: string;
  full_name: string;
  role: "user" | "admin";
  created_at: string;
}

export interface AuthResponse {
  user: AuthUser;
  csrf_token: string;
}

export interface ReportAction {
  id: number;
  report_id: number;
  actor_role: "pelapor" | "admin" | "petugas";
  action_type: "status_change" | "priority_change" | "action_note" | "report_created";
  note: string;
  created_at: string;
}

export interface Report {
  id: number;
  code: string;
  title: string;
  category: string;
  location: string;
  description: string;
  status: ReportStatus;
  is_priority: boolean;
  created_at: string;
  updated_at: string;
}

export interface ReportDetail extends Report {
  actions: ReportAction[];
}

export interface ReportListResponse {
  items: Report[];
  total: number;
}

export interface ReportCreatePayload {
  title: string;
  category: string;
  location: string;
  description: string;
  photo?: File;
}

export interface GalleryPhoto {
  report_id: number;
  code: string;
  title: string;
  category: string;
  location: string;
  status: ReportStatus;
  created_at: string;
  photo_url: string;
}

export interface ReportPatchPayload {
  status?: ReportStatus;
  is_priority?: boolean;
  note?: string;
}

export interface Health {
  status: string;
  database: string;
}
