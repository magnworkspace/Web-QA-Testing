// Thin wrapper over the Google PageSpeed Insights v5 API (real Lighthouse data).
// Works without a key at low rate limits; set GOOGLE_PSI_API_KEY for reliable use.

export type PsiResult = {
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
};

const ENDPOINT = "https://www.googleapis.com/pagespeedonline/v5/runPagespeed";

function score(cat: { score?: number } | undefined): number | null {
  if (!cat || typeof cat.score !== "number") return null;
  return Math.round(cat.score * 100);
}

export async function runPageSpeed(
  url: string,
  strategy: "mobile" | "desktop" = "mobile"
): Promise<PsiResult> {
  const params = new URLSearchParams();
  params.set("url", url);
  params.set("strategy", strategy);
  for (const c of ["performance", "accessibility", "best-practices", "seo"]) {
    params.append("category", c);
  }
  if (process.env.GOOGLE_PSI_API_KEY) params.set("key", process.env.GOOGLE_PSI_API_KEY);

  const res = await fetch(`${ENDPOINT}?${params.toString()}`, {
    // PSI can be slow; never cache.
    cache: "no-store",
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(
      `PageSpeed Insights failed (${res.status}). ${body.slice(0, 300)}`
    );
  }

  const data = await res.json();
  const lh = data.lighthouseResult ?? {};
  const cats = lh.categories ?? {};
  const audits = lh.audits ?? {};
  const field = data.loadingExperience?.metrics ?? {};

  const inpField = field.INTERACTION_TO_NEXT_PAINT?.percentile;

  return {
    performance: score(cats.performance),
    accessibility: score(cats.accessibility),
    bestPractices: score(cats["best-practices"]),
    seo: score(cats.seo),
    lcp: audits["largest-contentful-paint"]?.displayValue ?? null,
    inp: typeof inpField === "number" ? `${inpField} ms` : null,
    cls: audits["cumulative-layout-shift"]?.displayValue ?? null,
    fcp: audits["first-contentful-paint"]?.displayValue ?? null,
    tbt: audits["total-blocking-time"]?.displayValue ?? null,
    si: audits["speed-index"]?.displayValue ?? null,
  };
}
