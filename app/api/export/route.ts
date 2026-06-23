import { NextRequest, NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { prisma } from "@/lib/prisma";
import { resolveProject } from "@/lib/data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Col = { header: string; key: string; width: number };

const fmtDate = (d: Date) => new Date(d).toISOString().slice(0, 10);

async function buildRows(type: string, projectId: string): Promise<{ cols: Col[]; rows: Record<string, unknown>[] }> {
  if (type === "runs") {
    const runs = await prisma.testRun.findMany({ where: { projectId }, orderBy: { createdAt: "desc" } });
    return {
      cols: [
        { header: "Name", key: "name", width: 32 },
        { header: "Environment", key: "env", width: 16 },
        { header: "Status", key: "status", width: 12 },
        { header: "Passed", key: "pass", width: 10 },
        { header: "Failed", key: "fail", width: 10 },
        { header: "Created", key: "created", width: 14 },
      ],
      rows: runs.map((r) => ({ name: r.name, env: r.env, status: r.status, pass: r.pass, fail: r.fail, created: fmtDate(r.createdAt) })),
    };
  }
  if (type === "sites") {
    const sites = await prisma.site.findMany({
      where: { projectId }, orderBy: { createdAt: "desc" },
      include: { audits: { orderBy: { fetchedAt: "desc" }, take: 1 } },
    });
    return {
      cols: [
        { header: "Name", key: "name", width: 26 },
        { header: "URL", key: "url", width: 38 },
        { header: "Device", key: "device", width: 12 },
        { header: "Status", key: "status", width: 12 },
        { header: "Last performance", key: "perf", width: 16 },
        { header: "Last audited", key: "audited", width: 14 },
        { header: "Added", key: "created", width: 14 },
      ],
      rows: sites.map((s) => ({
        name: s.name, url: s.url, device: s.device, status: s.status,
        perf: s.audits[0]?.performance ?? "—",
        audited: s.audits[0] ? fmtDate(s.audits[0].fetchedAt) : "—",
        created: fmtDate(s.createdAt),
      })),
    };
  }
  // default: issues
  const issues = await prisma.issue.findMany({ where: { projectId }, orderBy: { createdAt: "desc" } });
  return {
    cols: [
      { header: "Code", key: "code", width: 12 },
      { header: "Title", key: "title", width: 44 },
      { header: "Severity", key: "severity", width: 12 },
      { header: "Status", key: "status", width: 14 },
      { header: "Page", key: "page", width: 16 },
      { header: "Browser", key: "browser", width: 14 },
      { header: "Assignee", key: "assignee", width: 14 },
      { header: "Description", key: "description", width: 60 },
      { header: "Reported", key: "created", width: 14 },
    ],
    rows: issues.map((i) => ({
      code: i.code, title: i.title, severity: i.severity, status: i.status,
      page: i.page, browser: i.browser, assignee: i.assignee, description: i.description,
      created: fmtDate(i.createdAt),
    })),
  };
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const type = sp.get("type") ?? "issues";
  const format = sp.get("format") === "csv" ? "csv" : "xlsx";

  const project = await resolveProject(sp.get("project"));
  if (!project) return NextResponse.json({ error: "No project" }, { status: 400 });

  const { cols, rows } = await buildRows(type, project.id);

  const wb = new ExcelJS.Workbook();
  wb.creator = "Vantage QA Portal";
  const ws = wb.addWorksheet(type.charAt(0).toUpperCase() + type.slice(1));
  ws.columns = cols;
  ws.getRow(1).font = { bold: true };
  ws.addRows(rows);

  const stamp = new Date().toISOString().slice(0, 10);
  const safeProject = project.name.replace(/[^a-z0-9]+/gi, "-").toLowerCase();
  const filename = `vantage-${safeProject}-${type}-${stamp}.${format}`;

  const buffer =
    format === "csv" ? await wb.csv.writeBuffer() : await wb.xlsx.writeBuffer();
  const contentType =
    format === "csv"
      ? "text/csv; charset=utf-8"
      : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

  return new NextResponse(buffer as ArrayBuffer, {
    headers: {
      "Content-Type": contentType,
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
