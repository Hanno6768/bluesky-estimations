import { request } from "./client";
import type { Project, ProjectDraft, ProjectItem, ProjectSummary } from "./contracts/projects";
export { detailsSchema } from "./contracts/projects";

// Browsers reserve randomUUID for secure contexts. LAN previews still have getRandomValues.
export function newItemId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join("-");
}

export type Details = Required<Omit<ProjectDraft, "items">>;
export const blankDetails: Details = { name: "", client: "", location: "", date: "", notes: "" };
export function detailsOf({ name, client, location, date, notes }: Details): Details {
  return { name, client, location, date, notes };
}
export function draft(project: Project, recalculate?: Set<string>): ProjectDraft {
  return {
    ...detailsOf(project),
    items: project.items.map(({ id, label, input }) => ({
      id,
      label,
      input,
      ...(recalculate?.has(id) ? { recalculate: true } : {}),
    })),
  };
}
export async function loadProjects(signal?: AbortSignal) {
  const { projects } = await request<{ projects: ProjectSummary[] }>(
    "/api/projects",
    "GET",
    undefined,
    signal,
  );
  return projects;
}
export async function loadProject(id: string, signal?: AbortSignal) {
  const { project } = await request<{ project: Project }>(
    "/api/projects/" + id,
    "GET",
    undefined,
    signal,
  );
  return project;
}
export async function createProject(body: ProjectDraft) {
  const { project } = await request<{ project: Project }>("/api/projects", "POST", body);
  return project;
}
export async function updateProject(id: string, version: number, body: ProjectDraft) {
  const { project } = await request<{ project: Project }>("/api/projects/" + id, "PUT", {
    version,
    ...body,
  });
  return project;
}
export function swapWithinGroup(items: ProjectItem[], id: string, step: -1 | 1) {
  const index = items.findIndex((item) => item.id === id);
  if (index === -1) return items;
  const selected = items[index];
  const other = items.filter((item) => item.input.module === selected.input.module);
  const sibling = other[other.indexOf(selected) + step];
  if (!sibling) return items;
  return items.map((item) => (item === sibling ? selected : item === selected ? sibling : item));
}
