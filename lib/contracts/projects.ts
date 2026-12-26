import { z } from "zod";
import type { CalcInput, CalcResult } from "@/lib/calc";
import { plainText, requiredText } from "./text";

export const PROJECT_LIMITS = {
  name: 120,
  client: 160,
  location: 160,
  notes: 4_000,
  label: 120,
  items: 250,
} as const;

export const projectNameSchema = requiredText(PROJECT_LIMITS.name);
export const projectLabelSchema = requiredText(PROJECT_LIMITS.label);

export const detailsSchema = z.strictObject({
  name: projectNameSchema,
  client: plainText(PROJECT_LIMITS.client),
  location: plainText(PROJECT_LIMITS.location),
  notes: plainText(PROJECT_LIMITS.notes, true),
  date: z.union([z.literal(""), z.iso.date().refine((date) => !date.startsWith("0000"))]),
});

/** Only these fields come from the editor. The server computes every result. */
export interface ProjectItemDraft {
  id: string;
  label: string;
  input: CalcInput;
  recalculate?: boolean;
}

export interface ProjectDraft {
  name: string;
  client?: string;
  location?: string;
  date?: string;
  notes?: string;
  items: ProjectItemDraft[];
}

export interface ProjectItem extends Omit<ProjectItemDraft, "recalculate"> {
  result: CalcResult;
  createdAt: string;
  updatedAt: string;
}

export interface Project extends Required<Omit<ProjectDraft, "items">> {
  id: string;
  version: number;
  createdAt: string;
  updatedAt: string;
  items: ProjectItem[];
}

export interface ProjectSummary extends Omit<Project, "items"> {
  itemCount: number;
}
