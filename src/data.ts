import type { Profile, Project, TechTree, VisitorBadge } from "./types.ts";

export async function getProjects(): Promise<Project[]> {
  const res = await fetch("./data/projects.json");

  if (!res.ok) {
    throw new Error("Could not fetch projects.");
  }

  return res.json();
}

export async function getProfile(): Promise<Profile> {
  const res = await fetch("./data/profile.json");

  if (!res.ok) {
    throw new Error("Could not fetch profile.");
  }

  return res.json();
}

export async function getTechTree(): Promise<TechTree> {
  const res = await fetch("./data/tech-tree.json");

  if (!res.ok) {
    throw new Error("Could not fetch tech tree.");
  }

  return res.json();
}

export async function getVisitorBadges(): Promise<VisitorBadge[]> {
  const res = await fetch("./data/visitor-badges.json");

  if (!res.ok) {
    throw new Error("Could not fetch visitor badges.");
  }

  return res.json();
}

export async function getProjectsBySlug(slug: string): Promise<Project | null> {
  const projects = await getProjects();
  if (!Array.isArray(projects)) return null;

  return projects.find((project) => project?.slug === slug) ?? null;
}
