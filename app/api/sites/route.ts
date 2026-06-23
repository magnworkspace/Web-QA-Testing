import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { resolveProject, getOrCreateProject } from "@/lib/data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const project = await resolveProject(req.nextUrl.searchParams.get("project"));
  if (!project) return NextResponse.json([]);
  const sites = await prisma.site.findMany({
    where: { projectId: project.id },
    orderBy: { createdAt: "desc" },
    include: { audits: { orderBy: { fetchedAt: "desc" }, take: 1 } },
  });
  return NextResponse.json(sites);
}

function normalizeUrl(raw: string): string | null {
  let v = raw.trim();
  if (!v) return null;
  if (!/^https?:\/\//i.test(v)) v = "https://" + v;
  try {
    const u = new URL(v);
    if (!u.hostname.includes(".")) return null;
    return u.toString().replace(/\/$/, "");
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Invalid body" }, { status: 400 });

  const url = normalizeUrl(String(body.url ?? ""));
  if (!url) return NextResponse.json({ error: "Enter a valid website URL" }, { status: 400 });

  const device = ["mobile", "tablet", "desktop"].includes(body.device) ? body.device : "desktop";
  const project = await getOrCreateProject(body.project ?? null);
  if (!project) return NextResponse.json({ error: "No project found" }, { status: 400 });

  const name =
    String(body.name ?? "").trim() ||
    new URL(url).hostname.replace(/^www\./, "");

  const site = await prisma.site.create({
    data: { name, url, device, projectId: project.id },
  });
  return NextResponse.json(site, { status: 201 });
}
