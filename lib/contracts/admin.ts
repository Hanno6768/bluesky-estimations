export const ADMIN_ACTIONS = [
  "revoke-sessions",
  "suspend",
  "restore",
  "grant-admin",
  "revoke-admin",
] as const;

export type AdminAction = (typeof ADMIN_ACTIONS)[number];
export type UserRole = "user" | "admin";

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  role: UserRole;
  locale: "en" | "ar";
  suspended: boolean;
  createdAt: string;
  lastActiveAt: string | null;
  sessionCount: number;
  projectCount: number;
}

export interface AdminEvent {
  id: string;
  createdAt: string;
  actorEmail: string | null;
  targetEmail: string | null;
  action: AdminAction | "resolve-feedback";
}

export interface FeedbackNote {
  id: string;
  message: string;
  locale: "en" | "ar";
  createdAt: string;
}

export interface AdminStats {
  users: number;
  verified: number;
  suspended: number;
  admins: number;
  projects: number;
  items: number;
}

export interface AdminDashboard {
  stats: AdminStats;
  users: AdminUser[];
  page: number;
  pages: number;
  total: number;
  events: AdminEvent[];
  feedback: FeedbackNote[];
}
