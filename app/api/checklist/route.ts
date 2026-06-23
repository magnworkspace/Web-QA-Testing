import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { resolveProject } from "@/lib/data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STATES = ["pass", "fail", "skip"];

// Toggle a checklist item's state. Sending the same state again clears it (matches prototype).
export async function PATCH(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const key = body?.key;
  const state = body?.state;
  if (!key || (state !== null && !STATES.includes(state))) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }
  const project = await resolveProject(body?.project ?? null);
  if (!project) return NextResponse.json({ error: "No project" }, { status: 400 });

  const item = await prisma.checklistItem.findUnique({
    where: { projectId_key: { projectId: project.id, key } },
  });
  if (!item) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const next = item.state === state ? null : state;
  const updated = await prisma.checklistItem.update({
    where: { id: item.id },
    data: { state: next },
  });
  return NextResponse.json(updated);
}
