"use client";

import { useCallback, useEffect, useMemo, useState, type CSSProperties } from "react";
import type { Bootstrap, Issue, Site } from "@/lib/types";
import {
  IconDashboard, IconRuns, IconDiff, IconIssues, IconPerf, IconSun, IconMoon,
  IconFilter, IconChevron, IconPhone, IconTablet, IconDesktop, IconPlay,
  IconSearch, IconBolt, IconGlobe, IconPlus, IconDownload, IconTrash,
} from "@/components/icons";

type View = "dashboard" | "runs" | "diff" | "issues" | "perf";
type Accent = "blue" | "indigo" | "teal" | "violet";
type Density = "comfortable" | "compact";
type Breakpoint = "mobile" | "tablet" | "desktop";

const ACCENT_HUE: Record<Accent, number> = { blue: 256, indigo: 274, teal: 200, violet: 300 };

const SEV: Record<string, [string, string, string]> = {
  critical: ["var(--fail)", "var(--fail-soft)", "Critical"],
  high: ["var(--warn)", "var(--warn-soft)", "High"],
  medium: ["var(--primary)", "var(--primary-soft)", "Medium"],
  low: ["var(--text-3)", "var(--surface-3)", "Low"],
};
const STAT: Record<string, [string, string, string]> = {
  open: ["var(--fail)", "var(--fail-soft)", "Open"],
  inprogress: ["var(--warn)", "var(--warn-soft)", "In progress"],
  resolved: ["var(--pass)", "var(--pass-soft)", "Resolved"],
};
const RUNST: Record<string, [string, string, string, string]> = {
  passed: ["var(--pass)", "var(--pass-soft)", "Passed", ""],
  failed: ["var(--fail)", "var(--fail-soft)", "Failed", ""],
  running: ["var(--primary)", "var(--primary-soft)", "Running", "vqpulse 1.2s ease-in-out infinite"],
};

const card: CSSProperties = {
  background: "var(--surface)", border: "1px solid var(--border)",
  borderRadius: 14, boxShadow: "var(--shadow)",
};
const sg = "'Space Grotesk',sans-serif";
const mono = "'JetBrains Mono',monospace";

function timeAgo(iso: string): string {
  const d = new Date(iso).getTime();
  const s = Math.floor((Date.now() - d) / 1000);
  if (s < 60) return "now";
  const m = Math.floor(s / 60); if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60); if (h < 24) return `${h}h ago`;
  const dd = Math.floor(h / 24); if (dd < 30) return `${dd}d ago`;
  return new Date(iso).toLocaleDateString();
}
function gaugeColor(s: number | null): string {
  if (s == null) return "var(--text-3)";
  return s >= 90 ? "var(--pass)" : s >= 50 ? "var(--warn)" : "var(--fail)";
}
function ratingColor(value: string | null, kind: "lcp" | "inp" | "cls" | "fcp" | "tbt" | "si"): string {
  if (!value) return "var(--text-3)";
  const n = parseFloat(value);
  const ms = /ms/i.test(value) ? n : /s/i.test(value) ? n * 1000 : n;
  const thresholds: Record<string, [number, number]> = {
    lcp: [2500, 4000], inp: [200, 500], fcp: [1800, 3000], tbt: [200, 600], si: [3400, 5800],
  };
  if (kind === "cls") {
    const c = n; return c <= 0.1 ? "var(--pass)" : c <= 0.25 ? "var(--warn)" : "var(--fail)";
  }
  const [g, ni] = thresholds[kind];
  return ms <= g ? "var(--pass)" : ms <= ni ? "var(--warn)" : "var(--fail)";
}

export default function Portal() {
  const [data, setData] = useState<Bootstrap | null>(null);
  const [view, setView] = useState<View>("dashboard");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [accent] = useState<Accent>("blue");
  const [density] = useState<Density>("comfortable");
  const [project, setProject] = useState<string>("Acme Storefront");
  const [breakpoint, setBreakpoint] = useState<Breakpoint>("desktop");
  const [diffPos, setDiffPos] = useState(50);

  const [severitySel, setSeveritySel] = useState("all");
  const [statusSel, setStatusSel] = useState("all");
  const [query, setQuery] = useState("");
  const [selId, setSelId] = useState<string | null>(null);

  const [perfDevice, setPerfDevice] = useState<"mobile" | "desktop">("mobile");
  const [perfSiteId, setPerfSiteId] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeMsg, setAnalyzeMsg] = useState<string | null>(null);

  const [addOpen, setAddOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [siteName, setSiteName] = useState("");
  const [siteUrl, setSiteUrl] = useState("");
  const [siteDevice, setSiteDevice] = useState<Breakpoint>("desktop");
  const [adding, setAdding] = useState(false);
  const [addErr, setAddErr] = useState<string | null>(null);

  const dark = theme === "dark";

  const load = useCallback(async (proj: string) => {
    const res = await fetch(`/api/bootstrap?project=${encodeURIComponent(proj)}`, { cache: "no-store" });
    if (!res.ok) return;
    const d: Bootstrap = await res.json();
    setData(d);
    if (d.project && d.project.name !== proj) setProject(d.project.name);
    setSelId((cur) => cur && d.issues.some((i) => i.id === cur) ? cur : d.issues[0]?.id ?? null);
    setPerfSiteId((cur) => cur && d.sites.some((s) => s.id === cur) ? cur : (d.sites.find((s) => s.audits[0])?.id ?? d.sites[0]?.id ?? null));
  }, []);

  useEffect(() => { load(project); }, [project, load]);

  const refresh = useCallback(() => load(project), [load, project]);

  // ---------- mutations ----------
  async function addSite(e?: React.FormEvent) {
    e?.preventDefault();
    setAddErr(null); setAdding(true);
    try {
      const res = await fetch("/api/sites", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: siteName, url: siteUrl, device: siteDevice, project }),
      });
      if (!res.ok) { const j = await res.json().catch(() => ({})); throw new Error(j.error || "Failed to add"); }
      setSiteName(""); setSiteUrl(""); setSiteDevice("desktop");
      await refresh();
    } catch (err) {
      setAddErr(err instanceof Error ? err.message : "Failed to add website");
    } finally { setAdding(false); }
  }
  async function deleteSite(id: string) {
    await fetch(`/api/sites/${id}`, { method: "DELETE" });
    await refresh();
  }
  async function setIssueStatus(id: string, status: string) {
    await fetch(`/api/issues/${id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }),
    });
    await refresh();
  }
  async function toggleCheck(key: string, state: string) {
    await fetch("/api/checklist", {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key, state, project }),
    });
    await refresh();
  }
  async function runAudit() {
    if (!perfSiteId) { setAnalyzeMsg("Add a website first, then select it to audit."); return; }
    setAnalyzing(true); setAnalyzeMsg(null);
    try {
      const res = await fetch("/api/audit", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ siteId: perfSiteId, strategy: perfDevice }),
      });
      if (!res.ok) { const j = await res.json().catch(() => ({})); throw new Error(j.error || "Audit failed"); }
      setAnalyzeMsg("Analyzed just now");
      await refresh();
    } catch (err) {
      setAnalyzeMsg(err instanceof Error ? err.message : "Audit failed");
    } finally { setAnalyzing(false); }
  }
  function doExport(type: string, format: string) {
    const url = `/api/export?type=${type}&format=${format}&project=${encodeURIComponent(project)}`;
    const a = document.createElement("a");
    a.href = url; a.rel = "noopener";
    document.body.appendChild(a); a.click(); a.remove();
    setExportOpen(false);
  }

  // ---------- derived ----------
  const accentColor = `oklch(${dark ? 0.69 : 0.56} 0.155 ${ACCENT_HUE[accent]})`;
  const compact = density === "compact";
  const padVal = compact ? "18px 20px" : "26px 30px";
  const cardPad = compact ? "15px" : "20px";
  const rowPad = compact ? "8px 14px" : "12px 14px";

  const issues = data?.issues ?? [];
  const sites = data?.sites ?? [];
  const checklist = data?.checklist ?? [];

  const openIssueCount = issues.filter((i) => i.status !== "resolved").length;

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    return issues.filter((i) => {
      if (severitySel !== "all" && i.severity !== severitySel) return false;
      if (statusSel !== "all" && i.status !== statusSel) return false;
      if (q && !(i.title.toLowerCase().includes(q) || i.page.toLowerCase().includes(q) || i.code.toLowerCase().includes(q))) return false;
      return true;
    });
  }, [issues, severitySel, statusSel, query]);

  const sel: Issue | null = issues.find((i) => i.id === selId) ?? filtered[0] ?? issues[0] ?? null;

  const titles: Record<View, [string, string]> = {
    dashboard: ["Overview", "Validation status across your sites"],
    runs: ["Test runs", "Run and record QA checklists"],
    diff: ["Visual diff", "Compare baseline vs. current build"],
    issues: ["Issues", "Track and triage UI defects"],
    perf: ["Performance", "PageSpeed Insights & Lighthouse audit"],
  };
  const [viewTitle, viewSub] = titles[view];

  const bpWidth = { mobile: "390px", tablet: "768px", desktop: "100%" }[breakpoint];
  const bpLabel = { mobile: "390px (Mobile)", tablet: "768px (Tablet)", desktop: "1440px (Desktop)" }[breakpoint];

  const wrapStyle: CSSProperties = {
    ["--primary" as string]: accentColor, ["--pad" as string]: padVal,
    ["--cardpad" as string]: cardPad, ["--rowpad" as string]: rowPad,
    display: "flex", height: "100vh", width: "100%", overflow: "hidden",
    background: "var(--bg)", color: "var(--text)", fontSize: 14,
  };

  return (
    <div data-theme={theme} style={wrapStyle}>
      <Sidebar
        view={view} setView={setView} dark={dark} openIssueCount={openIssueCount}
        toggleTheme={() => setTheme(dark ? "light" : "dark")} sitesCount={sites.length}
      />

      <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
        {/* TOPBAR */}
        <header style={{ height: 64, flex: "none", borderBottom: "1px solid var(--border)", background: "var(--surface)", display: "flex", alignItems: "center", gap: 16, padding: "0 26px" }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontFamily: sg, fontWeight: 600, fontSize: 17, letterSpacing: "-.3px", whiteSpace: "nowrap" }}>{viewTitle}</div>
            <div style={{ fontSize: 12, color: "var(--text-3)", marginTop: 1 }}>{viewSub}</div>
          </div>

          <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 12 }}>
            {/* project select */}
            <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
              <IconFilter style={{ position: "absolute", left: 11, pointerEvents: "none", stroke: "var(--text-3)" }} />
              <select value={project} onChange={(e) => setProject(e.target.value)}
                style={{ appearance: "none", background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 9, padding: "9px 30px 9px 32px", fontSize: 13, fontWeight: 600, color: "var(--text)", fontFamily: "inherit", cursor: "pointer", outline: "none" }}>
                {(data?.projects ?? [{ id: "x", name: project }]).map((p) => <option key={p.id}>{p.name}</option>)}
              </select>
              <IconChevron style={{ position: "absolute", right: 10, pointerEvents: "none", stroke: "var(--text-3)" }} />
            </div>

            {/* add website dropdown */}
            <div style={{ position: "relative" }}>
              <button onClick={() => { setAddOpen((v) => !v); setExportOpen(false); }}
                style={{ display: "flex", alignItems: "center", gap: 7, background: "var(--surface-2)", color: "var(--text)", border: "1px solid var(--border)", borderRadius: 9, padding: "9px 13px", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
                <IconPlus /> Add website <IconChevron size={12} style={{ stroke: "var(--text-3)" }} />
              </button>
              {addOpen && (
                <AddSitePanel
                  name={siteName} setName={setSiteName} url={siteUrl} setUrl={setSiteUrl}
                  device={siteDevice} setDevice={setSiteDevice} adding={adding} err={addErr}
                  onSubmit={addSite} sites={sites} onDelete={deleteSite} onClose={() => setAddOpen(false)}
                />
              )}
            </div>

            {/* export */}
            <div style={{ position: "relative" }}>
              <button onClick={() => { setExportOpen((v) => !v); setAddOpen(false); }}
                style={{ display: "flex", alignItems: "center", gap: 7, background: "var(--surface-2)", color: "var(--text)", border: "1px solid var(--border)", borderRadius: 9, padding: "9px 13px", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
                <IconDownload /> Export <IconChevron size={12} style={{ stroke: "var(--text-3)" }} />
              </button>
              {exportOpen && <ExportMenu onPick={doExport} onClose={() => setExportOpen(false)} />}
            </div>

            {/* breakpoint segmented */}
            <div style={{ display: "flex", background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 9, padding: 3, gap: 2 }}>
              {([["mobile", IconPhone], ["tablet", IconTablet], ["desktop", IconDesktop]] as const).map(([id, Ico]) => {
                const active = breakpoint === id;
                return (
                  <button key={id} title={id} onClick={() => setBreakpoint(id)}
                    style={{ width: 32, height: 30, border: "none", borderRadius: 6, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", transition: ".15s", background: active ? "var(--primary)" : "transparent", color: active ? "#fff" : "var(--text-2)" }}>
                    <Ico />
                  </button>
                );
              })}
            </div>

            <button onClick={() => setView("runs")}
              style={{ display: "flex", alignItems: "center", gap: 7, background: "var(--primary)", color: "#fff", border: "none", borderRadius: 9, padding: "10px 15px", fontSize: 13, fontWeight: 600, cursor: "pointer", boxShadow: "0 3px 10px rgba(47,107,237,.28)" }}>
              <IconPlay /> New test run
            </button>
          </div>
        </header>

        {/* CONTENT */}
        <main style={{ flex: 1, overflowY: "auto", padding: "var(--pad,26px)" }}>
          {!data ? (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", color: "var(--text-3)", gap: 10 }}>
              <span style={{ width: 18, height: 18, border: "2px solid var(--border-strong)", borderTopColor: "var(--primary)", borderRadius: "50%", animation: "vqspin .8s linear infinite" }} />
              Loading workspace…
            </div>
          ) : (
            <>
              {view === "dashboard" && <Dashboard data={data} openIssueCount={openIssueCount} goRuns={() => setView("runs")} goPerf={() => setView("perf")} />}
              {view === "runs" && <Runs checklist={checklist} project={project} onToggle={toggleCheck} />}
              {view === "diff" && <DiffView diffPos={diffPos} setDiffPos={setDiffPos} bpWidth={bpWidth} bpLabel={bpLabel} />}
              {view === "issues" && (
                <Issues
                  filtered={filtered} sel={sel} selId={sel?.id ?? null} setSelId={setSelId}
                  severitySel={severitySel} setSeveritySel={setSeveritySel}
                  statusSel={statusSel} setStatusSel={setStatusSel} query={query} setQuery={setQuery}
                  onStatus={setIssueStatus}
                />
              )}
              {view === "perf" && (
                <Perf
                  sites={sites} perfSiteId={perfSiteId} setPerfSiteId={setPerfSiteId}
                  perfDevice={perfDevice} setPerfDevice={setPerfDevice}
                  analyzing={analyzing} analyzeMsg={analyzeMsg} onAnalyze={runAudit}
                />
              )}
            </>
          )}
        </main>
      </div>

      {(addOpen || exportOpen) && (
        <div onClick={() => { setAddOpen(false); setExportOpen(false); }}
          style={{ position: "fixed", inset: 0, zIndex: 10 }} />
      )}
    </div>
  );
}

/* ============================ SIDEBAR ============================ */
function Sidebar({ view, setView, dark, openIssueCount, toggleTheme, sitesCount }: {
  view: View; setView: (v: View) => void; dark: boolean; openIssueCount: number; toggleTheme: () => void; sitesCount: number;
}) {
  const nav = (id: View): CSSProperties => ({
    display: "flex", alignItems: "center", gap: 11, padding: "9px 11px", borderRadius: 9,
    cursor: "pointer", fontSize: 13.5, fontWeight: 600, transition: "background .15s,color .15s",
    color: view === id ? "var(--side-active-text)" : "var(--side-text)",
    background: view === id ? "var(--side-active)" : "transparent",
  });
  const items: [View, string, React.FC<{ size?: number }>][] = [
    ["dashboard", "Dashboard", IconDashboard], ["runs", "Test runs", IconRuns],
    ["diff", "Visual diff", IconDiff], ["issues", "Issues", IconIssues], ["perf", "Performance", IconPerf],
  ];
  return (
    <aside style={{ width: 248, flex: "none", background: "var(--side-bg)", display: "flex", flexDirection: "column", borderRight: "1px solid var(--side-border)" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 11, padding: "20px 18px 18px" }}>
        <div style={{ width: 34, height: 34, borderRadius: 10, background: "linear-gradient(145deg,var(--primary),var(--primary-2))", display: "flex", alignItems: "center", justifyContent: "center", flex: "none", boxShadow: "0 4px 12px rgba(47,107,237,.35)" }}>
          <div style={{ width: 12, height: 12, background: "#fff", borderRadius: 3, transform: "rotate(45deg)" }} />
        </div>
        <div style={{ lineHeight: 1.1 }}>
          <div style={{ fontFamily: sg, fontWeight: 700, fontSize: 17, color: "#fff", letterSpacing: "-.3px" }}>Vantage</div>
          <div style={{ fontSize: 10.5, color: "var(--side-dim)", fontWeight: 600, letterSpacing: ".6px", textTransform: "uppercase", marginTop: 1 }}>QA &amp; UI Validation</div>
        </div>
      </div>

      <div style={{ padding: "6px 12px 4px", fontSize: 10.5, fontWeight: 700, letterSpacing: ".7px", textTransform: "uppercase", color: "var(--side-dim)" }}>Workspace</div>
      <nav style={{ display: "flex", flexDirection: "column", gap: 3, padding: "4px 12px" }}>
        {items.map(([id, label, Ico]) => (
          <a key={id} onClick={() => setView(id)} style={nav(id)}>
            <Ico size={18} />{label}
            {id === "issues" && <span style={{ marginLeft: "auto", background: "var(--fail)", color: "#fff", fontSize: 11, fontWeight: 700, padding: "1px 7px", borderRadius: 20, fontFamily: mono }}>{openIssueCount}</span>}
          </a>
        ))}
      </nav>

      <div style={{ padding: "14px 14px 8px", marginTop: 8 }}>
        <div style={{ background: "var(--side-surface)", border: "1px solid var(--side-border)", borderRadius: 12, padding: 13 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 9 }}>
            <span style={{ fontSize: 11.5, fontWeight: 700, color: "var(--side-text)" }}>Suite health</span>
            <span style={{ fontSize: 11.5, fontWeight: 700, color: "#7ee0a8", fontFamily: mono }}>92%</span>
          </div>
          <div style={{ height: 7, borderRadius: 6, background: "rgba(255,255,255,.08)", overflow: "hidden", display: "flex" }}>
            <div style={{ width: "92%", background: "linear-gradient(90deg,var(--primary),#5fd0a0)" }} />
          </div>
          <div style={{ fontSize: 11, color: "var(--side-dim)", marginTop: 9, lineHeight: 1.4 }}>248 checks · {openIssueCount} open issues · {sitesCount} sites monitored</div>
        </div>
      </div>

      <div style={{ marginTop: "auto", padding: "12px 14px", borderTop: "1px solid var(--side-border)", display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{ width: 34, height: 34, borderRadius: 9, background: "linear-gradient(145deg,#3a4a6b,#26334d)", display: "flex", alignItems: "center", justifyContent: "center", color: "#dce6f7", fontWeight: 700, fontSize: 13, flex: "none" }}>MK</div>
        <div style={{ lineHeight: 1.2, minWidth: 0, flex: 1 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: "var(--side-active-text)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>Maya Krishnan</div>
          <div style={{ fontSize: 11, color: "var(--side-dim)" }}>QA Lead</div>
        </div>
        <button onClick={toggleTheme} title="Toggle theme" style={{ width: 32, height: 32, flex: "none", borderRadius: 8, border: "1px solid var(--side-border)", background: "transparent", color: "var(--side-text)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
          {dark ? <IconSun /> : <IconMoon />}
        </button>
      </div>
    </aside>
  );
}

/* ===================== ADD SITE PANEL ===================== */
function AddSitePanel(props: {
  name: string; setName: (s: string) => void; url: string; setUrl: (s: string) => void;
  device: Breakpoint; setDevice: (d: Breakpoint) => void; adding: boolean; err: string | null;
  onSubmit: (e?: React.FormEvent) => void; sites: Site[]; onDelete: (id: string) => void; onClose: () => void;
}) {
  const inputStyle: CSSProperties = { width: "100%", background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 8, padding: "9px 11px", fontSize: 13, color: "var(--text)", fontFamily: "inherit", outline: "none" };
  const label: CSSProperties = { fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".4px", color: "var(--text-3)", marginBottom: 5, display: "block" };
  return (
    <div style={{ position: "absolute", top: "calc(100% + 8px)", right: 0, width: 320, zIndex: 20, ...card, padding: 16 }}>
      <div style={{ fontFamily: sg, fontWeight: 600, fontSize: 14.5, marginBottom: 12 }}>Add a website to monitor</div>
      <form onSubmit={props.onSubmit}>
        <div style={{ marginBottom: 10 }}>
          <label style={label}>Website URL</label>
          <input value={props.url} onChange={(e) => props.setUrl(e.target.value)} placeholder="https://example.com" style={inputStyle} autoFocus />
        </div>
        <div style={{ marginBottom: 10 }}>
          <label style={label}>Name <span style={{ fontWeight: 500, textTransform: "none", letterSpacing: 0 }}>(optional)</span></label>
          <input value={props.name} onChange={(e) => props.setName(e.target.value)} placeholder="Marketing homepage" style={inputStyle} />
        </div>
        <div style={{ marginBottom: 12 }}>
          <label style={label}>Default device</label>
          <div style={{ display: "flex", gap: 6 }}>
            {(["mobile", "tablet", "desktop"] as const).map((d) => (
              <button type="button" key={d} onClick={() => props.setDevice(d)}
                style={{ flex: 1, textTransform: "capitalize", fontSize: 12, fontWeight: 600, padding: "7px 0", borderRadius: 7, cursor: "pointer", border: `1px solid ${props.device === d ? "var(--primary)" : "var(--border)"}`, background: props.device === d ? "var(--primary-soft)" : "transparent", color: props.device === d ? "var(--primary)" : "var(--text-2)" }}>
                {d}
              </button>
            ))}
          </div>
        </div>
        {props.err && <div style={{ fontSize: 12, color: "var(--fail)", marginBottom: 10 }}>{props.err}</div>}
        <button type="submit" disabled={props.adding}
          style={{ width: "100%", background: "var(--primary)", color: "#fff", border: "none", borderRadius: 8, padding: "10px", fontSize: 13, fontWeight: 600, cursor: props.adding ? "default" : "pointer", opacity: props.adding ? 0.7 : 1 }}>
          {props.adding ? "Adding…" : "Add website"}
        </button>
      </form>

      {props.sites.length > 0 && (
        <div style={{ marginTop: 14, borderTop: "1px solid var(--border)", paddingTop: 12 }}>
          <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".4px", color: "var(--text-3)", marginBottom: 8 }}>Monitored ({props.sites.length})</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6, maxHeight: 180, overflowY: "auto" }}>
            {props.sites.map((s) => (
              <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{s.name}</div>
                  <div style={{ fontFamily: mono, fontSize: 11, color: "var(--text-3)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{s.url}</div>
                </div>
                <button onClick={() => props.onDelete(s.id)} title="Remove" style={{ flex: "none", width: 26, height: 26, borderRadius: 7, border: "1px solid var(--border)", background: "transparent", color: "var(--text-3)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <IconTrash size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ===================== EXPORT MENU ===================== */
function ExportMenu({ onPick, onClose }: { onPick: (type: string, format: string) => void; onClose: () => void }) {
  const rows: [string, string][] = [["issues", "Issues"], ["runs", "Test runs"], ["sites", "Monitored sites"]];
  return (
    <div style={{ position: "absolute", top: "calc(100% + 8px)", right: 0, width: 248, zIndex: 20, ...card, padding: 12 }}>
      <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".4px", color: "var(--text-3)", marginBottom: 8 }}>Export to spreadsheet</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        {rows.map(([type, label]) => (
          <div key={type} style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 4px" }}>
            <span style={{ flex: 1, fontSize: 13, fontWeight: 600 }}>{label}</span>
            {(["xlsx", "csv"] as const).map((f) => (
              <button key={f} onClick={() => onPick(type, f)}
                style={{ fontSize: 11.5, fontWeight: 700, fontFamily: mono, textTransform: "uppercase", padding: "5px 9px", borderRadius: 7, border: "1px solid var(--border)", background: "var(--surface-2)", color: "var(--text-2)", cursor: "pointer" }}>
                {f}
              </button>
            ))}
          </div>
        ))}
      </div>
      <button onClick={onClose} style={{ marginTop: 6, width: "100%", fontSize: 12, color: "var(--text-3)", background: "transparent", border: "none", cursor: "pointer", padding: 4 }}>Close</button>
    </div>
  );
}

/* ===================== DASHBOARD ===================== */
function Dashboard({ data, openIssueCount, goRuns, goPerf }: { data: Bootstrap; openIssueCount: number; goRuns: () => void; goPerf: () => void }) {
  const sevOrder = ["critical", "high", "medium", "low"] as const;
  const openCounts: Record<string, number> = { critical: 0, high: 0, medium: 0, low: 0 };
  data.issues.forEach((i) => { if (i.status !== "resolved") openCounts[i.severity]++; });
  const maxSev = Math.max(1, ...sevOrder.map((s) => openCounts[s]));
  const sevBars = sevOrder.map((s) => ({ label: SEV[s][2], count: openCounts[s], color: SEV[s][0], w: Math.round((openCounts[s] / maxSev) * 100) + "%" }));

  const audits = data.audits ?? [];
  const avgPerf = audits.length ? Math.round(audits.reduce((a, x) => a + (x.performance ?? 0), 0) / audits.length) : 86;
  const latest = audits[0];

  const mkBars = (heights: number[], hot: number) => heights.map((h, idx) => ({ h: h + "%", c: idx >= heights.length - hot ? "var(--primary)" : "var(--primary-soft)" }));
  const kpis = [
    { label: "Pages audited", value: "248", delta: "+12", bars: mkBars([35, 48, 40, 55, 60, 52, 70, 82], 2) },
    { label: "Pass rate", value: "92%", delta: "+3.4%", bars: mkBars([70, 66, 74, 72, 80, 78, 86, 92], 3) },
    { label: "Open issues", value: String(openIssueCount), delta: "−4", bars: mkBars([90, 84, 76, 70, 62, 58, 50, 44], 2) },
    { label: "Avg performance", value: String(avgPerf), delta: "+5", bars: mkBars([60, 58, 66, 70, 72, 78, 80, 86], 3) },
  ];

  const recentRuns = data.runs.slice(0, 5).map((r) => {
    const [tc, bg, lbl, anim] = RUNST[r.status];
    return { ...r, stTxt: tc, stBg: bg, stLabel: lbl, anim, failTxt: r.fail > 0 ? "var(--fail)" : "var(--text-3)", time: timeAgo(r.createdAt) };
  });

  const cwv = [
    { short: "LCP", value: latest?.lcp ?? "2.4 s", k: "lcp" as const },
    { short: "INP", value: latest?.inp ?? "180 ms", k: "inp" as const },
    { short: "CLS", value: latest?.cls ?? "0.08", k: "cls" as const },
  ];

  return (
    <div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 16 }}>
        {kpis.map((k) => (
          <div key={k.label} style={{ ...card, padding: "var(--cardpad,20px)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
              <span style={{ fontSize: 12.5, fontWeight: 600, color: "var(--text-2)" }}>{k.label}</span>
              <span style={{ fontSize: 11.5, fontWeight: 700, fontFamily: mono, padding: "2px 7px", borderRadius: 20, color: "var(--pass)", background: "var(--pass-soft)" }}>{k.delta}</span>
            </div>
            <div style={{ fontFamily: sg, fontWeight: 700, fontSize: 30, letterSpacing: "-1px", marginTop: 8, lineHeight: 1 }}>{k.value}</div>
            <div style={{ display: "flex", alignItems: "flex-end", gap: 3, height: 30, marginTop: 12 }}>
              {k.bars.map((b, i) => <div key={i} style={{ flex: 1, borderRadius: 2, background: b.c, height: b.h }} />)}
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1.7fr 1fr", gap: 16, marginTop: 16 }}>
        <div style={{ ...card, overflow: "hidden" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 18px 12px" }}>
            <h3 style={{ margin: 0, fontFamily: sg, fontWeight: 600, fontSize: 15 }}>Recent test runs</h3>
            <a onClick={goRuns} style={{ fontSize: 12.5, fontWeight: 600, color: "var(--primary)", cursor: "pointer" }}>View all</a>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr auto auto auto", padding: "0 6px 8px" }}>
            <div style={{ display: "contents" }}>
              {["Run", "Status", "Checks", "When"].map((h, i) => (
                <div key={h} style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".5px", color: "var(--text-3)", padding: "6px 12px", textAlign: i > 1 ? "right" : "left" }}>{h}</div>
              ))}
            </div>
            {recentRuns.map((r) => (
              <div key={r.id} style={{ display: "contents" }}>
                <div style={{ padding: "11px 12px", borderTop: "1px solid var(--border)", minWidth: 0 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{r.name}</div>
                  <div style={{ fontSize: 11.5, color: "var(--text-3)", marginTop: 1 }}>{r.env}</div>
                </div>
                <div style={{ padding: "11px 12px", borderTop: "1px solid var(--border)", display: "flex", alignItems: "center" }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 600, padding: "3px 9px", borderRadius: 20, color: r.stTxt, background: r.stBg }}>
                    <span style={{ width: 6, height: 6, borderRadius: "50%", background: "currentColor", animation: r.anim || undefined }} />{r.stLabel}
                  </span>
                </div>
                <div style={{ padding: "11px 12px", borderTop: "1px solid var(--border)", textAlign: "right", fontFamily: mono, fontSize: 12.5, whiteSpace: "nowrap" }}>
                  <span style={{ color: "var(--pass)" }}>{r.pass}</span><span style={{ color: "var(--text-3)" }}> / </span><span style={{ color: r.failTxt }}>{r.fail}</span>
                </div>
                <div style={{ padding: "11px 12px", borderTop: "1px solid var(--border)", textAlign: "right", fontSize: 12, color: "var(--text-3)", whiteSpace: "nowrap" }}>{r.time}</div>
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ ...card, padding: "var(--cardpad,20px)" }}>
            <h3 style={{ margin: "0 0 14px", fontFamily: sg, fontWeight: 600, fontSize: 15 }}>Open issues by severity</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 13 }}>
              {sevBars.map((s) => (
                <div key={s.label}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, marginBottom: 5 }}>
                    <span style={{ fontWeight: 600, color: "var(--text-2)" }}>{s.label}</span>
                    <span style={{ fontFamily: mono, fontWeight: 600, color: "var(--text)" }}>{s.count}</span>
                  </div>
                  <div style={{ height: 8, borderRadius: 6, background: "var(--surface-3)", overflow: "hidden" }}>
                    <div style={{ height: "100%", borderRadius: 6, background: s.color, width: s.w }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ ...card, padding: "var(--cardpad,20px)" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 13 }}>
              <h3 style={{ margin: 0, fontFamily: sg, fontWeight: 600, fontSize: 15 }}>Core Web Vitals</h3>
              <a onClick={goPerf} style={{ fontSize: 12.5, fontWeight: 600, color: "var(--primary)", cursor: "pointer" }}>Audit</a>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 10 }}>
              {cwv.map((c) => (
                <div key={c.short} style={{ textAlign: "center", background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 11, padding: "12px 6px" }}>
                  <div style={{ fontFamily: sg, fontWeight: 700, fontSize: 19, letterSpacing: "-.5px", color: ratingColor(c.value, c.k) }}>{c.value}</div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-3)", fontFamily: mono, marginTop: 3 }}>{c.short}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ===================== RUNS / CHECKLIST ===================== */
function Runs({ checklist, project, onToggle }: { checklist: Bootstrap["checklist"]; project: string; onToggle: (key: string, state: string) => void }) {
  const groupsMap = new Map<string, { name: string; items: typeof checklist }>();
  checklist.forEach((it) => {
    if (!groupsMap.has(it.groupKey)) groupsMap.set(it.groupKey, { name: it.groupName, items: [] });
    groupsMap.get(it.groupKey)!.items.push(it);
  });
  let passCount = 0, failCount = 0, skipCount = 0;
  checklist.forEach((it) => { if (it.state === "pass") passCount++; else if (it.state === "fail") failCount++; else if (it.state === "skip") skipCount++; });
  const total = checklist.length;
  const done = passCount + failCount + skipCount;
  const pct = (n: number) => (total ? (n / total) * 100 : 0) + "%";

  const DOT: Record<string, string> = { pass: "var(--pass)", fail: "var(--fail)", skip: "var(--text-3)" };
  const btnStyle = (active: boolean, kind: "pass" | "fail" | "skip"): CSSProperties => {
    const cmap = { pass: "var(--pass)", fail: "var(--fail)", skip: "var(--text-3)" };
    const smap = { pass: "var(--pass-soft)", fail: "var(--fail-soft)", skip: "var(--surface-3)" };
    return {
      fontSize: 12, fontWeight: 700, padding: "5px 11px", borderRadius: 7, cursor: "pointer", fontFamily: "inherit", transition: ".12s",
      color: active ? cmap[kind] : "var(--text-3)", background: active ? smap[kind] : "transparent",
      border: `1px solid ${active ? cmap[kind] : "var(--border)"}`,
    };
  };

  return (
    <div>
      <div style={{ ...card, padding: "var(--cardpad,20px)", marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap" }}>
          <div style={{ flex: 1, minWidth: 200 }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
              <span style={{ fontFamily: sg, fontWeight: 700, fontSize: 15 }}>QA checklist · {project}</span>
              <span style={{ fontSize: 12, color: "var(--text-3)" }}>{done} of {total} checked</span>
            </div>
            <div style={{ height: 9, borderRadius: 6, background: "var(--surface-3)", overflow: "hidden", marginTop: 10, display: "flex" }}>
              <div style={{ background: "var(--pass)", width: pct(passCount) }} />
              <div style={{ background: "var(--fail)", width: pct(failCount) }} />
              <div style={{ background: "var(--text-3)", width: pct(skipCount) }} />
            </div>
          </div>
          <div style={{ display: "flex", gap: 18 }}>
            {[["Passed", passCount, "var(--pass)"], ["Failed", failCount, "var(--fail)"], ["Skipped", skipCount, "var(--text-3)"]].map(([l, n, c]) => (
              <div key={l as string} style={{ textAlign: "center" }}>
                <div style={{ fontFamily: sg, fontWeight: 700, fontSize: 22, color: c as string }}>{n as number}</div>
                <div style={{ fontSize: 11, color: "var(--text-3)", fontWeight: 600 }}>{l as string}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {[...groupsMap.values()].map((g) => {
          const gp = g.items.filter((i) => i.state === "pass").length;
          return (
            <div key={g.name} style={{ ...card, overflow: "hidden" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "13px 18px", borderBottom: "1px solid var(--border)" }}>
                <span style={{ fontFamily: sg, fontWeight: 600, fontSize: 14.5 }}>{g.name}</span>
                <span style={{ fontSize: 11.5, fontWeight: 700, color: "var(--text-3)", fontFamily: mono, background: "var(--surface-3)", padding: "2px 8px", borderRadius: 20 }}>{gp}/{g.items.length}</span>
              </div>
              <div>
                {g.items.map((it) => (
                  <div key={it.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "var(--rowpad,12px 14px)", paddingLeft: 18, paddingRight: 18, borderTop: "1px solid var(--border)" }}>
                    <span style={{ width: 8, height: 8, borderRadius: "50%", flex: "none", background: it.state ? DOT[it.state] : "var(--border-strong)" }} />
                    <span style={{ flex: 1, fontSize: 13.5, fontWeight: 500, color: it.state === "skip" ? "var(--text-3)" : "var(--text)" }}>{it.label}</span>
                    <div style={{ display: "flex", gap: 5 }}>
                      <button onClick={() => onToggle(it.key, "pass")} style={btnStyle(it.state === "pass", "pass")}>Pass</button>
                      <button onClick={() => onToggle(it.key, "fail")} style={btnStyle(it.state === "fail", "fail")}>Fail</button>
                      <button onClick={() => onToggle(it.key, "skip")} style={btnStyle(it.state === "skip", "skip")}>Skip</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ===================== DIFF ===================== */
function DiffView({ diffPos, setDiffPos, bpWidth, bpLabel }: { diffPos: number; setDiffPos: (n: number) => void; bpWidth: string; bpLabel: string }) {
  const clipRight = 100 - diffPos;
  const chip: CSSProperties = { display: "flex", alignItems: "center", gap: 9, background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 10, padding: "8px 14px", boxShadow: "var(--shadow-sm)" };
  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 16, flexWrap: "wrap" }}>
        <div style={chip}><span style={{ fontSize: 12, fontWeight: 600, color: "var(--text-2)" }}>Page</span><span style={{ fontFamily: mono, fontSize: 13, color: "var(--text)" }}>/home</span></div>
        <div style={chip}><span style={{ fontSize: 12, fontWeight: 600, color: "var(--text-2)" }}>Viewport</span><span style={{ fontFamily: mono, fontSize: 13, fontWeight: 600, color: "var(--primary)" }}>{bpLabel}</span></div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, background: "var(--fail-soft)", borderRadius: 10, padding: "8px 14px" }}>
          <span style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--fail)" }} />
          <span style={{ fontSize: 12.5, fontWeight: 700, color: "var(--fail)" }}>2.8% pixels changed</span>
        </div>
        <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
          <button style={{ fontSize: 12.5, fontWeight: 600, padding: "9px 14px", borderRadius: 9, border: "1px solid var(--border)", background: "var(--surface)", color: "var(--text)", cursor: "pointer" }}>Approve baseline</button>
          <button style={{ fontSize: 12.5, fontWeight: 600, padding: "9px 14px", borderRadius: 9, border: "none", background: "var(--fail)", color: "#fff", cursor: "pointer" }}>Flag as bug</button>
        </div>
      </div>

      <div style={{ ...card, padding: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12, fontSize: 11.5, fontWeight: 700, letterSpacing: ".5px", textTransform: "uppercase" }}>
          <span style={{ color: "var(--text-3)" }}>◀ Baseline</span>
          <span style={{ color: "var(--primary)" }}>Current build ▶</span>
        </div>
        <div style={{ maxWidth: bpWidth, margin: "0 auto", transition: "max-width .25s" }}>
          <div style={{ position: "relative", width: "100%", height: 440, borderRadius: 10, overflow: "hidden", border: "1px solid var(--border-strong)", userSelect: "none" }}>
            <div style={{ position: "absolute", inset: 0, background: "repeating-linear-gradient(135deg,var(--surface-2),var(--surface-2) 11px,var(--surface-3) 11px,var(--surface-3) 22px)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <span style={{ fontFamily: mono, fontSize: 12, color: "var(--text-3)", background: "var(--surface)", padding: "6px 12px", borderRadius: 7, border: "1px solid var(--border)" }}>baseline · /home</span>
            </div>
            <div style={{ position: "absolute", inset: 0, clipPath: `inset(0 ${clipRight}% 0 0)`, background: "repeating-linear-gradient(135deg,oklch(0.95 0.03 256),oklch(0.95 0.03 256) 11px,oklch(0.92 0.045 256) 11px,oklch(0.92 0.045 256) 22px)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <span style={{ fontFamily: mono, fontSize: 12, color: "var(--primary)", background: "var(--surface)", padding: "6px 12px", borderRadius: 7, border: "1px solid var(--primary)" }}>current build · /home</span>
            </div>
            <div style={{ position: "absolute", top: 0, bottom: 0, left: `${diffPos}%`, width: 2, background: "var(--primary)", boxShadow: "0 0 0 1px rgba(255,255,255,.4)" }}>
              <div style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-50%)", width: 30, height: 30, borderRadius: "50%", background: "var(--primary)", boxShadow: "0 2px 8px rgba(0,0,0,.3)", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff" }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M9 7l-4 5 4 5M15 7l4 5-4 5" /></svg>
              </div>
            </div>
            <input className="vqslider" type="range" min={0} max={100} value={diffPos} onChange={(e) => setDiffPos(+e.target.value)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", margin: 0 }} />
          </div>
        </div>
        <div style={{ textAlign: "center", marginTop: 12, fontSize: 12, color: "var(--text-3)" }}>Drag the handle to compare · viewport switches in the top bar</div>
      </div>
    </div>
  );
}

/* ===================== ISSUES ===================== */
function Issues(props: {
  filtered: Issue[]; sel: Issue | null; selId: string | null; setSelId: (id: string) => void;
  severitySel: string; setSeveritySel: (s: string) => void; statusSel: string; setStatusSel: (s: string) => void;
  query: string; setQuery: (s: string) => void; onStatus: (id: string, status: string) => void;
}) {
  const { filtered, sel } = props;
  const selStyle: CSSProperties = { appearance: "none", background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 9, padding: "9px 12px", fontSize: 12.5, fontWeight: 600, color: "var(--text)", fontFamily: "inherit", cursor: "pointer", outline: "none" };
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1.35fr 1fr", gap: 16, alignItems: "start" }}>
      <div style={{ ...card, overflow: "hidden" }}>
        <div style={{ padding: "14px 16px", borderBottom: "1px solid var(--border)", display: "flex", gap: 9, flexWrap: "wrap" }}>
          <div style={{ position: "relative", flex: 1, minWidth: 150, display: "flex", alignItems: "center" }}>
            <IconSearch style={{ position: "absolute", left: 11, pointerEvents: "none", stroke: "var(--text-3)" }} />
            <input value={props.query} onChange={(e) => props.setQuery(e.target.value)} placeholder="Search issues…"
              style={{ width: "100%", background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 9, padding: "9px 12px 9px 32px", fontSize: 13, color: "var(--text)", fontFamily: "inherit", outline: "none" }} />
          </div>
          <select value={props.severitySel} onChange={(e) => props.setSeveritySel(e.target.value)} style={selStyle}>
            <option value="all">All severities</option><option value="critical">Critical</option><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option>
          </select>
          <select value={props.statusSel} onChange={(e) => props.setStatusSel(e.target.value)} style={selStyle}>
            <option value="all">All status</option><option value="open">Open</option><option value="inprogress">In progress</option><option value="resolved">Resolved</option>
          </select>
        </div>
        <div style={{ maxHeight: 560, overflowY: "auto" }}>
          {filtered.map((i) => {
            const isSel = sel && i.id === sel.id;
            const [stc, sts, stl] = STAT[i.status];
            return (
              <div key={i.id} onClick={() => props.setSelId(i.id)}
                style={{ display: "flex", gap: 12, padding: "13px 16px", borderTop: "1px solid var(--border)", cursor: "pointer", borderLeft: `3px solid ${isSel ? "var(--primary)" : "transparent"}`, background: isSel ? "var(--surface-2)" : "transparent" }}>
                <span style={{ width: 9, height: 9, borderRadius: 3, flex: "none", marginTop: 4, background: SEV[i.severity][0] }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 600, lineHeight: 1.35 }}>{i.title}</div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 5, flexWrap: "wrap" }}>
                    <span style={{ fontFamily: mono, fontSize: 11, color: "var(--text-3)" }}>{i.page}</span>
                    <span style={{ fontSize: 11, color: "var(--text-3)" }}>· {i.browser} · {timeAgo(i.createdAt)}</span>
                  </div>
                </div>
                <span style={{ alignSelf: "flex-start", fontSize: 11, fontWeight: 700, padding: "3px 9px", borderRadius: 20, whiteSpace: "nowrap", color: stc, background: sts }}>{stl}</span>
              </div>
            );
          })}
          {filtered.length === 0 && <div style={{ padding: "48px 16px", textAlign: "center", color: "var(--text-3)", fontSize: 13 }}>No issues match these filters.</div>}
        </div>
      </div>

      <div style={{ ...card, position: "sticky", top: 0, overflow: "hidden" }}>
        {sel && (
          <div>
            <div style={{ padding: "18px 20px", borderBottom: "1px solid var(--border)" }}>
              <div style={{ display: "flex", gap: 8, marginBottom: 11 }}>
                <span style={{ fontSize: 11, fontWeight: 700, padding: "3px 9px", borderRadius: 20, color: SEV[sel.severity][0], background: SEV[sel.severity][1] }}>{SEV[sel.severity][2]}</span>
                <span style={{ fontSize: 11, fontWeight: 700, padding: "3px 9px", borderRadius: 20, color: STAT[sel.status][0], background: STAT[sel.status][1] }}>{STAT[sel.status][2]}</span>
                <span style={{ marginLeft: "auto", fontFamily: mono, fontSize: 11.5, color: "var(--text-3)" }}>{sel.code}</span>
              </div>
              <h3 style={{ margin: 0, fontFamily: sg, fontWeight: 600, fontSize: 17, lineHeight: 1.3 }}>{sel.title}</h3>
            </div>
            <div style={{ padding: "18px 20px" }}>
              <div style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: "10px 16px", fontSize: 13, marginBottom: 18 }}>
                <span style={{ color: "var(--text-3)", fontWeight: 600 }}>Page</span><span style={{ fontFamily: mono, fontSize: 12.5 }}>{sel.page}</span>
                <span style={{ color: "var(--text-3)", fontWeight: 600 }}>Browser</span><span>{sel.browser}</span>
                <span style={{ color: "var(--text-3)", fontWeight: 600 }}>Reported</span><span>{timeAgo(sel.createdAt)}</span>
                <span style={{ color: "var(--text-3)", fontWeight: 600 }}>Assignee</span><span>{sel.assignee}</span>
              </div>
              <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".5px", color: "var(--text-3)", marginBottom: 6 }}>Description</div>
              <p style={{ margin: "0 0 18px", fontSize: 13.5, lineHeight: 1.55, color: "var(--text-2)" }}>{sel.description}</p>
              <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".5px", color: "var(--text-3)", marginBottom: 8 }}>Steps to reproduce</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 20 }}>
                {(sel.steps ?? []).map((st) => (
                  <div key={st.n} style={{ display: "flex", gap: 10, fontSize: 13, lineHeight: 1.45 }}>
                    <span style={{ width: 20, height: 20, flex: "none", borderRadius: 6, background: "var(--surface-3)", color: "var(--text-2)", fontSize: 11, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: mono }}>{st.n}</span>
                    <span style={{ color: "var(--text-2)" }}>{st.t}</span>
                  </div>
                ))}
              </div>
              <div style={{ display: "flex", gap: 9 }}>
                <button onClick={() => props.onStatus(sel.id, "resolved")} style={{ flex: 1, fontSize: 13, fontWeight: 600, padding: 10, borderRadius: 9, border: "none", background: "var(--pass)", color: "#fff", cursor: "pointer" }}>Mark resolved</button>
                <button onClick={() => props.onStatus(sel.id, "open")} style={{ fontSize: 13, fontWeight: 600, padding: "10px 16px", borderRadius: 9, border: "1px solid var(--border)", background: "var(--surface)", color: "var(--text)", cursor: "pointer" }}>Reopen</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ===================== PERFORMANCE ===================== */
function Perf(props: {
  sites: Site[]; perfSiteId: string | null; setPerfSiteId: (id: string) => void;
  perfDevice: "mobile" | "desktop"; setPerfDevice: (d: "mobile" | "desktop") => void;
  analyzing: boolean; analyzeMsg: string | null; onAnalyze: () => void;
}) {
  const site = props.sites.find((s) => s.id === props.perfSiteId) ?? null;
  const audit = site?.audits?.[0] ?? null;

  const gaugeData = [
    ["Performance", audit?.performance ?? null], ["Accessibility", audit?.accessibility ?? null],
    ["Best practices", audit?.bestPractices ?? null], ["SEO", audit?.seo ?? null],
  ] as const;

  const vitals = [
    { short: "LCP", label: "Largest Contentful Paint", value: audit?.lcp ?? "—", k: "lcp" as const },
    { short: "INP", label: "Interaction to Next Paint", value: audit?.inp ?? "—", k: "inp" as const },
    { short: "CLS", label: "Cumulative Layout Shift", value: audit?.cls ?? "—", k: "cls" as const },
    { short: "FCP", label: "First Contentful Paint", value: audit?.fcp ?? "—", k: "fcp" as const },
    { short: "TBT", label: "Total Blocking Time", value: audit?.tbt ?? "—", k: "tbt" as const },
    { short: "SI", label: "Speed Index", value: audit?.si ?? "—", k: "si" as const },
  ];
  const opportunities = [
    { label: "Properly size images", save: "1.2 s", color: "var(--fail)" },
    { label: "Eliminate render-blocking resources", save: "0.8 s", color: "var(--warn)" },
    { label: "Reduce unused JavaScript", save: "0.6 s", color: "var(--warn)" },
    { label: "Serve images in next-gen formats", save: "0.5 s", color: "var(--primary)" },
  ];
  const dseg = (id: "mobile" | "desktop"): CSSProperties => ({
    fontSize: 12.5, fontWeight: 600, padding: "7px 14px", border: "none", borderRadius: 6, cursor: "pointer",
    fontFamily: "inherit", transition: ".15s",
    background: props.perfDevice === id ? "var(--primary)" : "transparent", color: props.perfDevice === id ? "#fff" : "var(--text-2)",
  });

  return (
    <div>
      <div style={{ ...card, padding: "var(--cardpad,20px)", marginBottom: 16 }}>
        <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
          <div style={{ position: "relative", flex: 1, minWidth: 240, display: "flex", alignItems: "center" }}>
            <IconGlobe style={{ position: "absolute", left: 12, pointerEvents: "none", stroke: "var(--text-3)" }} />
            <select value={props.perfSiteId ?? ""} onChange={(e) => props.setPerfSiteId(e.target.value)}
              style={{ width: "100%", appearance: "none", background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 9, padding: "11px 12px 11px 36px", fontSize: 13, fontFamily: mono, color: "var(--text)", outline: "none", cursor: "pointer" }}>
              {props.sites.length === 0 && <option value="">No sites — add one from the top bar</option>}
              {props.sites.map((s) => <option key={s.id} value={s.id}>{s.url}</option>)}
            </select>
          </div>
          <div style={{ display: "flex", background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 9, padding: 3, gap: 2 }}>
            <button onClick={() => props.setPerfDevice("mobile")} style={dseg("mobile")}>Mobile</button>
            <button onClick={() => props.setPerfDevice("desktop")} style={dseg("desktop")}>Desktop</button>
          </div>
          <button onClick={props.onAnalyze} disabled={props.analyzing}
            style={{ display: "flex", alignItems: "center", gap: 7, background: "var(--primary)", color: "#fff", border: "none", borderRadius: 9, padding: "11px 18px", fontSize: 13, fontWeight: 600, cursor: props.analyzing ? "default" : "pointer", opacity: props.analyzing ? 0.7 : 1, boxShadow: "0 3px 10px rgba(47,107,237,.28)" }}>
            <IconBolt /> {props.analyzing ? "Analyzing…" : "Analyze"}
          </button>
        </div>
        <div style={{ fontSize: 12, color: props.analyzeMsg && !/just now|Last/.test(props.analyzeMsg) ? "var(--fail)" : "var(--text-3)", marginTop: 11 }}>
          {props.analyzing ? "Running real Lighthouse audit via PageSpeed Insights…" : (props.analyzeMsg ?? (audit ? `Last analyzed ${timeAgo(audit.fetchedAt)}` : "No audit yet — pick a site and hit Analyze"))} · Lab data · {props.perfDevice === "mobile" ? "Mobile" : "Desktop"}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 16, marginBottom: 16 }}>
        {gaugeData.map(([label, score]) => {
          const col = gaugeColor(score);
          const deg = score == null ? 0 : (score * 3.6);
          return (
            <div key={label} style={{ ...card, padding: 18, display: "flex", flexDirection: "column", alignItems: "center" }}>
              <div style={{ position: "relative", width: 104, height: 104, borderRadius: "50%", background: `conic-gradient(${col} ${deg.toFixed(1)}deg, var(--surface-3) 0deg)`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <div style={{ width: 80, height: 80, borderRadius: "50%", background: "var(--surface)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <span style={{ fontFamily: sg, fontWeight: 700, fontSize: 28, letterSpacing: "-1px", color: col }}>{score ?? "—"}</span>
                </div>
              </div>
              <div style={{ fontSize: 13, fontWeight: 600, marginTop: 13, textAlign: "center" }}>{label}</div>
            </div>
          );
        })}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr", gap: 16, alignItems: "start" }}>
        <div style={{ ...card, padding: "var(--cardpad,20px)" }}>
          <h3 style={{ margin: "0 0 14px", fontFamily: sg, fontWeight: 600, fontSize: 15 }}>Core Web Vitals &amp; metrics</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 12 }}>
            {vitals.map((v) => {
              const col = ratingColor(v.value === "—" ? null : v.value, v.k);
              return (
                <div key={v.short} style={{ border: "1px solid var(--border)", borderRadius: 11, padding: 14, background: "var(--surface-2)" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                    <span style={{ width: 8, height: 8, borderRadius: "50%", background: col }} />
                    <span style={{ fontSize: 11, fontWeight: 700, fontFamily: mono, color: "var(--text-3)" }}>{v.short}</span>
                  </div>
                  <div style={{ fontFamily: sg, fontWeight: 700, fontSize: 23, letterSpacing: "-.5px", marginTop: 8, color: col }}>{v.value}</div>
                  <div style={{ fontSize: 11.5, color: "var(--text-3)", marginTop: 3, lineHeight: 1.3 }}>{v.label}</div>
                </div>
              );
            })}
          </div>
        </div>

        <div style={{ ...card, padding: "var(--cardpad,20px)" }}>
          <h3 style={{ margin: "0 0 4px", fontFamily: sg, fontWeight: 600, fontSize: 15 }}>Opportunities</h3>
          <div style={{ fontSize: 12, color: "var(--text-3)", marginBottom: 14 }}>Estimated savings if addressed</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {opportunities.map((o) => (
              <div key={o.label} style={{ display: "flex", alignItems: "center", gap: 11, padding: "11px 13px", border: "1px solid var(--border)", borderRadius: 10 }}>
                <span style={{ width: 9, height: 9, borderRadius: 3, flex: "none", background: o.color }} />
                <span style={{ flex: 1, fontSize: 13, fontWeight: 500, lineHeight: 1.3 }}>{o.label}</span>
                <span style={{ fontFamily: mono, fontSize: 12.5, fontWeight: 600, color: o.color, whiteSpace: "nowrap" }}>−{o.save}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
