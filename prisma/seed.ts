import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const ISSUES = [
  { code: "UI-241", title: "Primary CTA fails AA contrast on hero", severity: "critical", status: "open", page: "/home", browser: "Chrome 126", assignee: "Maya K.", description: 'The "Shop now" button uses a 3.1:1 contrast ratio against the hero gradient, below the 4.5:1 WCAG AA threshold for normal text.', steps: [{ n: 1, t: "Open /home on desktop" }, { n: 2, t: "Run the contrast checker on the hero CTA" }, { n: 3, t: "Observe ratio reported as 3.1:1" }] },
  { code: "UI-238", title: "Mobile nav menu overlaps logo at 375px", severity: "high", status: "open", page: "/", browser: "Safari iOS", assignee: "Jordan D.", description: "At the 375px breakpoint the hamburger drawer renders above the brand mark, hiding it when expanded.", steps: [{ n: 1, t: "Set viewport to 375px" }, { n: 2, t: "Tap the hamburger icon" }, { n: 3, t: "Logo is obscured by the menu panel" }] },
  { code: "UI-235", title: "Checkout email validation accepts spaces", severity: "high", status: "inprogress", page: "/checkout", browser: "Firefox 128", assignee: "Alex L.", description: "Trailing and leading whitespace in the email field passes client validation and reaches the API.", steps: [{ n: 1, t: "Go to /checkout" }, { n: 2, t: 'Enter " test@x.com " with spaces' }, { n: 3, t: "Form submits without error" }] },
  { code: "UI-230", title: "Product images not lazy-loaded", severity: "medium", status: "open", page: "/products", browser: "Chrome 126", assignee: "Maya K.", description: "All 40 grid images load eagerly, adding ~1.2s to LCP on slow connections.", steps: [{ n: 1, t: "Open /products with network throttling" }, { n: 2, t: "Inspect image loading attribute" }, { n: 3, t: 'No loading="lazy" present' }] },
  { code: "UI-228", title: "Footer links missing focus indicator", severity: "medium", status: "inprogress", page: "/*", browser: "Edge 126", assignee: "Jordan D.", description: "Keyboard focus on footer anchors shows no visible outline, failing 2.4.7.", steps: [{ n: 1, t: "Tab to the footer" }, { n: 2, t: "Observe no focus ring on links" }] },
  { code: "UI-224", title: "Layout shift on web-font load (CLS 0.12)", severity: "high", status: "open", page: "/home", browser: "Chrome 126", assignee: "Alex L.", description: "Headline reflows when the custom font swaps in, producing a 0.12 cumulative layout shift.", steps: [{ n: 1, t: "Hard-reload /home" }, { n: 2, t: "Watch the hero headline jump on font swap" }] },
  { code: "UI-219", title: "Search input placeholder contrast low", severity: "low", status: "resolved", page: "/search", browser: "Safari 17", assignee: "Maya K.", description: "Placeholder text measured at 4.2:1; bumped to 4.7:1 in the latest build.", steps: [{ n: 1, t: "Open /search" }, { n: 2, t: "Inspect placeholder color" }] },
  { code: "UI-216", title: "Tablet hero crops headline at 768px", severity: "medium", status: "open", page: "/", browser: "Chrome 126", assignee: "Jordan D.", description: "The hero container clips the second line of the headline between 768–820px widths.", steps: [{ n: 1, t: "Set viewport to 768px" }, { n: 2, t: "Headline is cut off by overflow:hidden" }] },
];

const RUNS = [
  { name: "Nightly regression", env: "Production", status: "passed", pass: 142, fail: 0 },
  { name: "PR #482 — Cart redesign", env: "Preview", status: "failed", pass: 38, fail: 5 },
  { name: "Accessibility sweep", env: "Staging", status: "passed", pass: 64, fail: 2 },
  { name: "Checkout flow E2E", env: "Staging", status: "running", pass: 21, fail: 1 },
  { name: "Cross-browser matrix", env: "Production", status: "passed", pass: 96, fail: 3 },
];

const CHECK_GROUPS = [
  { groupKey: "resp", groupName: "Responsive Layout", items: [["r1", "Mobile 375px layout renders", "pass"], ["r2", "Tablet 768px layout renders", "pass"], ["r3", "Desktop 1440px layout renders", "pass"], ["r4", "No horizontal scroll on any breakpoint", "pass"], ["r5", "Touch targets ≥ 44px", "fail"]] },
  { groupKey: "a11y", groupName: "Accessibility", items: [["a1", "Color contrast meets AA", "pass"], ["a2", "All images have alt text", "fail"], ["a3", "Full keyboard navigation", "pass"], ["a4", "Focus indicators visible", "pass"], ["a5", "ARIA labels on interactive controls", null]] },
  { groupKey: "forms", groupName: "Forms & Validation", items: [["f1", "Inline validation messages", "pass"], ["f2", "Required-field handling", "pass"], ["f3", "Error states styled correctly", "pass"], ["f4", "Submit disabled while loading", null]] },
  { groupKey: "perf", groupName: "Performance", items: [["p1", "LCP under 2.5s", "pass"], ["p2", "No unexpected layout shift", "pass"], ["p3", "Images lazy-loaded", "fail"], ["p4", "Fonts preloaded", null]] },
  { groupKey: "cross", groupName: "Cross-browser", items: [["c1", "Chrome", "pass"], ["c2", "Safari", "pass"], ["c3", "Firefox", "pass"], ["c4", "Edge", "skip"]] },
];

async function seedProject(name: string, primary: boolean) {
  const project = await prisma.project.upsert({
    where: { name },
    update: {},
    create: { name },
  });

  // wipe + reseed children for idempotency
  await prisma.issue.deleteMany({ where: { projectId: project.id } });
  await prisma.testRun.deleteMany({ where: { projectId: project.id } });
  await prisma.checklistItem.deleteMany({ where: { projectId: project.id } });

  if (primary) {
    await prisma.issue.createMany({ data: ISSUES.map((i) => ({ ...i, projectId: project.id })) });
    await prisma.testRun.createMany({ data: RUNS.map((r) => ({ ...r, projectId: project.id })) });
    let order = 0;
    for (const g of CHECK_GROUPS) {
      for (const [key, label, state] of g.items) {
        await prisma.checklistItem.create({
          data: {
            projectId: project.id, key: key as string, groupKey: g.groupKey,
            groupName: g.groupName, label: label as string,
            state: (state as string | null) ?? null, sortOrder: order++,
          },
        });
      }
    }
    // a couple of monitored sites + one real-looking audit
    const existing = await prisma.site.findFirst({ where: { projectId: project.id, url: "https://acme-store.com" } });
    if (!existing) {
      const site = await prisma.site.create({
        data: { name: "Acme Storefront", url: "https://acme-store.com", device: "mobile", projectId: project.id },
      });
      await prisma.audit.create({
        data: {
          siteId: site.id, device: "mobile",
          performance: 86, accessibility: 96, bestPractices: 92, seo: 100,
          lcp: "2.4 s", inp: "180 ms", cls: "0.08", fcp: "1.6 s", tbt: "320 ms", si: "3.1 s",
        },
      });
      await prisma.site.create({
        data: { name: "Acme Blog", url: "https://blog.acme-store.com", device: "desktop", projectId: project.id },
      });
    }
  }

  return project;
}

async function main() {
  await seedProject("Acme Storefront", true);
  await seedProject("Marketing Site", false);
  await seedProject("Docs Portal", false);
  console.log("✅ Seed complete");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
