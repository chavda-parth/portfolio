export async function getProjects() {
  const res = await fetch("./data/projects.json");

  if (!res.ok) {
    throw new Error("Could not fetch projects.");
  }

  return res.json()
}

export async function getProfile() {
  const res = await fetch("./data/profile.json");

  if (!res.ok) {
    throw new Error("Could not fetch profile.");
  }

  return res.json()
}

export async function getTechTree() {
  const res = await fetch("./data/tech-tree.json");

  if (!res.ok) {
    throw new Error("Could not fetch tech tree.");
  }

  return res.json()
}

export async function getVisitorBadges() {
  const res = await fetch("./data/visitor-badges.json");

  if (!res.ok) {
    throw new Error("Could not fetch visitor badges.");
  }

  return res.json()
}

export async function getProjectsBySlug(slug) {
  const projects = await getProjects();

  const project = projects.find(proj => proj.slug === slug) ?? null;

  return project;
}