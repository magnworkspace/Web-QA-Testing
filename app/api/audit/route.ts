import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { runPageSpeed } from "@/lib/psi";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60; // PSI can take a while

// Run a real PageSpeed Insights audit for a Site and persist it.
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const siteId = body?.siteId as string | undefined;
  const strategy = body?.strategy === "desktop" ? "desktop" : "mobile";
  if (!siteId) return NextResponse.json({ error: "siteId required" }, { status: 400 });

  const site = await prisma.site.findUnique({ where: { id: siteId } });
  if (!site) return NextResponse.json({ error: "Site not found" }, { status: 404 });

  try {
    const result = await runPageSpeed(site.url, strategy);
    const audit = await prisma.audit.create({
      data: { siteId: site.id, device: strategy, ...result },
    });
    return NextResponse.json({ ...audit, siteName: site.name, siteUrl: site.url });
  } catch (e) {
    console.error(e);
    const msg = e instanceof Error ? e.message : "Audit failed";
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}
