export type Step = { n: number; t: string };

export type Audit = {
  id: string;
  device: string;
  performance: number | null;
  accessibility: number | null;
  bestPractices: number | null;
  seo: number | null;
  lcp: string | null;
  inp: string | null;
  cls: string | null;
  fcp: string | null;
  tbt: string | null;
  si: string | null;
  fetchedAt: string;
  siteName?: string;
  siteUrl?: string;
};

export type Site = {
  id: string;
  name: string;
  url: string;
  device: string;
  status: string;
  createdAt: string;
  audits: Audit[];
};

export type Issue = {
  id: string;
  code: string;
  title: string;
  severity: "critical" | "high" | "medium" | "low";
  status: "open" | "inprogress" | "resolved";
  page: string;
  browser: string;
  assignee: string;
  description: string;
  steps: Step[];
  createdAt: string;
};

export type TestRun = {
  id: string;
  name: string;
  env: string;
  status: "passed" | "failed" | "running";
  pass: number;
  fail: number;
  createdAt: string;
};

export type ChecklistItem = {
  id: string;
  key: string;
  groupKey: string;
  groupName: string;
  label: string;
  state: "pass" | "fail" | "skip" | null;
  sortOrder: number;
};

export type Bootstrap = {
  projects: { id: string; name: string }[];
  project: { id: string; name: string } | null;
  sites: Site[];
  issues: Issue[];
  runs: TestRun[];
  checklist: ChecklistItem[];
  audits: Audit[];
};
