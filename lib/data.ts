import { prisma } from "@/lib/prisma";

/** Resolve a project by name, falling back to the first project. */
export async function resolveProject(name?: string | null) {
  if (name) {
    const p = await prisma.project.findUnique({ where: { name } });
    if (p) return p;
  }
  return prisma.project.findFirst({ orderBy: { createdAt: "asc" } });
}

export async function getBootstrap(name?: string | null) {
  const projects = await prisma.project.findMany({
    orderBy: { createdAt: "asc" },
    select: { id: true, name: true },
  });
  const project = await resolveProject(name);
  if (!project) {
    return { projects, project: null, sites: [], issues: [], runs: [], checklist: [], audits: [] };
  }

  const [sites, issues, runs, checklist] = await Promise.all([
    prisma.site.findMany({
      where: { projectId: project.id },
      orderBy: { createdAt: "desc" },
      include: { audits: { orderBy: { fetchedAt: "desc" }, take: 1 } },
    }),
    prisma.issue.findMany({ where: { projectId: project.id }, orderBy: { createdAt: "desc" } }),
    prisma.testRun.findMany({ where: { projectId: project.id }, orderBy: { createdAt: "desc" } }),
    prisma.checklistItem.findMany({ where: { projectId: project.id }, orderBy: { sortOrder: "asc" } }),
  ]);

  // latest audit per site, flattened for the dashboard/perf views
  const audits = sites
    .map((s) => (s.audits[0] ? { ...s.audits[0], siteName: s.name, siteUrl: s.url } : null))
    .filter(Boolean);

  return { projects, project: { id: project.id, name: project.name }, sites, issues, runs, checklist, audits };
}
