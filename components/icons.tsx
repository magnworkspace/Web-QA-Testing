import type { CSSProperties } from "react";

type P = { size?: number; style?: CSSProperties; sw?: number };
const base = (size = 18, sw = 1.9): React.SVGProps<SVGSVGElement> => ({
  width: size, height: size, viewBox: "0 0 24 24", fill: "none",
  stroke: "currentColor", strokeWidth: sw,
});

export const IconDashboard = (p: P) => (
  <svg {...base(p.size, p.sw)} style={p.style}><rect x="3" y="3" width="7" height="7" rx="1.6" /><rect x="14" y="3" width="7" height="7" rx="1.6" /><rect x="3" y="14" width="7" height="7" rx="1.6" /><rect x="14" y="14" width="7" height="7" rx="1.6" /></svg>
);
export const IconRuns = (p: P) => (
  <svg {...base(p.size, p.sw)} style={p.style}><rect x="5" y="4" width="14" height="17" rx="2.2" /><path d="M9 4.5h6v2.5H9z" /><path d="M8.4 13l2.2 2.2 4.2-4.6" /></svg>
);
export const IconDiff = (p: P) => (
  <svg {...base(p.size, p.sw)} style={p.style}><rect x="3" y="4" width="8" height="16" rx="1.8" /><rect x="13" y="4" width="8" height="16" rx="1.8" /><path d="M12 2.5v19" strokeDasharray="2.5 2.5" /></svg>
);
export const IconIssues = (p: P) => (
  <svg {...base(p.size, p.sw)} style={p.style}><circle cx="12" cy="12" r="9" /><path d="M12 7.5v5.5" /><path d="M12 16.3h.01" /></svg>
);
export const IconPerf = (p: P) => (
  <svg {...base(p.size, p.sw)} strokeLinejoin="round" strokeLinecap="round" style={p.style}><path d="M3 13h3.5l2.5 6 4-13 2.5 7H21" /></svg>
);
export const IconSun = (p: P) => (
  <svg {...base(p.size ?? 17, p.sw)} strokeLinecap="round" style={p.style}><circle cx="12" cy="12" r="4.2" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19" /></svg>
);
export const IconMoon = (p: P) => (
  <svg {...base(p.size ?? 17, p.sw)} strokeLinejoin="round" style={p.style}><path d="M20.5 13.2A8 8 0 1 1 10.8 3.5 6.3 6.3 0 0 0 20.5 13.2z" /></svg>
);
export const IconFilter = (p: P) => (
  <svg {...base(p.size ?? 15, p.sw ?? 2)} style={p.style}><path d="M3 8.5h10M3 4.5h6M3 12.5h18" /></svg>
);
export const IconChevron = (p: P) => (
  <svg {...base(p.size ?? 13, p.sw ?? 2.4)} strokeLinecap="round" strokeLinejoin="round" style={p.style}><path d="M6 9l6 6 6-6" /></svg>
);
export const IconPhone = (p: P) => (
  <svg {...base(p.size ?? 15, p.sw)} style={p.style}><rect x="7" y="3" width="10" height="18" rx="2.2" /><path d="M10.5 18h3" /></svg>
);
export const IconTablet = (p: P) => (
  <svg {...base(p.size ?? 15, p.sw)} style={p.style}><rect x="4" y="3" width="16" height="18" rx="2.2" /><path d="M10.5 18h3" /></svg>
);
export const IconDesktop = (p: P) => (
  <svg {...base(p.size ?? 15, p.sw)} style={p.style}><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 20h8M12 16v4" /></svg>
);
export const IconPlay = (p: P) => (
  <svg {...base(p.size ?? 15, p.sw ?? 2.2)} strokeLinecap="round" style={p.style}><path d="M5 3.5l14 8.5-14 8.5z" /></svg>
);
export const IconSearch = (p: P) => (
  <svg {...base(p.size ?? 15, p.sw ?? 2)} style={p.style}><circle cx="11" cy="11" r="7" /><path d="M21 21l-4-4" /></svg>
);
export const IconBolt = (p: P) => (
  <svg {...base(p.size ?? 15, p.sw ?? 2.2)} strokeLinecap="round" strokeLinejoin="round" style={p.style}><path d="M13 2L4.5 13H11l-1 9 8.5-11H12z" /></svg>
);
export const IconGlobe = (p: P) => (
  <svg {...base(p.size ?? 16, p.sw)} style={p.style}><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 2.6 2.5 15.4 0 18M12 3c-2.5 2.6-2.5 15.4 0 18" /></svg>
);
export const IconPlus = (p: P) => (
  <svg {...base(p.size ?? 15, p.sw ?? 2.2)} strokeLinecap="round" style={p.style}><path d="M12 5v14M5 12h14" /></svg>
);
export const IconDownload = (p: P) => (
  <svg {...base(p.size ?? 15, p.sw ?? 2)} strokeLinecap="round" strokeLinejoin="round" style={p.style}><path d="M12 3v12M7 10l5 5 5-5M5 21h14" /></svg>
);
export const IconTrash = (p: P) => (
  <svg {...base(p.size ?? 15, p.sw ?? 2)} strokeLinecap="round" strokeLinejoin="round" style={p.style}><path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13" /></svg>
);
