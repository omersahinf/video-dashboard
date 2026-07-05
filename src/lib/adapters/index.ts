import { listRealProjects, getRealProject } from "./real";
import { listPovProjects, getPovProject } from "./povguy";
import { listPastTenseProjects, getPastTenseProject } from "./pasttense";
import { ProjectDetail, ProjectSummary, SourceId } from "./types";

export const SOURCE_LABELS: Record<SourceId, string> = {
  real: "Real (documentary)",
  povguy: "POV Guy",
  pasttense: "Past Tense",
};

export async function listAllProjects(): Promise<{ projects: ProjectSummary[]; errors: string[] }> {
  const results = await Promise.allSettled([listRealProjects(), listPovProjects(), listPastTenseProjects()]);
  const projects: ProjectSummary[] = [];
  const errors: string[] = [];
  const names: SourceId[] = ["real", "povguy", "pasttense"];
  results.forEach((r, i) => {
    if (r.status === "fulfilled") projects.push(...r.value);
    else errors.push(`${names[i]}: ${String(r.reason?.message ?? r.reason)}`);
  });
  projects.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
  return { projects, errors };
}

export async function getProject(source: SourceId, id: string): Promise<ProjectDetail | null> {
  if (source === "real") return getRealProject(id);
  if (source === "povguy") return getPovProject(id);
  if (source === "pasttense") return getPastTenseProject(id);
  return null;
}
