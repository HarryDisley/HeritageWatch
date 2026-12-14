import Link from "next/link";
import type { Metadata } from "next";
import type { DpiCategory, DpiTier } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { DPI_TIER_META } from "@/lib/display";
import { shareMeta } from "@/lib/seo";

export const dynamic = "force-dynamic";

const TITLE = "Digital Preservation Index";
const DESCRIPTION =
  "How extensively each heritage site has been documented online, through photography, archives, 3D models, virtual tours and scholarship, and how Standing measures it.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/dpi" },
  ...shareMeta(`${TITLE}: how well is each site documented?`, DESCRIPTION, "/dpi"),
};

const TIER_ORDER: DpiTier[] = ["EXTENSIVE", "MODERATE", "LIMITED", "MINIMAL"];

// What counts as evidence in each category (from the project methodology).
const CATEGORIES: { key: DpiCategory; label: string; what: string }[] = [
  {
    key: "PHOTOGRAPHIC",
    label: "Photography",
    what: "A meaningful body of professional or archival-quality images from an institutional or archival source, not just a few tourist snapshots.",
  },
  {
    key: "ARCHIVAL_RECORDS",
    label: "Archival and official records",
    what: "Nomination dossiers, official heritage listings, and conservation or excavation reports.",
  },
  {
    key: "THREE_D_DOCUMENTATION",
    label: "3D documentation",
    what: "Laser scans or photogrammetry models that can be viewed publicly, such as those from CyArk, Scan the World or university projects.",
  },
  {
    key: "VIRTUAL_TOUR",
    label: "Virtual tour",
    what: "Official or institutional 360-degree tours and immersive platforms such as Google Arts & Culture.",
  },
  {
    key: "ACADEMIC_SCHOLARLY",
    label: "Academic work",
    what: "Peer-reviewed archaeological or architectural studies and published surveys.",
  },
];

// Tier colours are deliberately NOT the four status colours. Those mean
// "threat status" everywhere on Standing; documentation uses a separate,
// single-hue scale (darker = more documented).
const TIER_SHADE: Record<DpiTier, string> = {
  EXTENSIVE: "#114b46",
  MODERATE: "#1f7a71",
  LIMITED: "#82bab2",
  MINIMAL: "#d6ebe7",
};

const RULES: Record<DpiTier, string> = {
  EXTENSIVE:
    "Substantive evidence in at least four of the five categories, including at least one visual category (photography or virtual tour) and one technical or scholarly category (archival records, 3D or academic work).",
  MODERATE:
    "Substantive evidence in two or three categories, typically archival records plus photography, without 3D or virtual-tour depth.",
  LIMITED:
    "Evidence in only one category, or thin evidence spread across several.",
  MINIMAL:
    "No substantive public documentation found beyond passing mentions.",
};

export default async function DpiPage() {
  const sites = await prisma.site.findMany({
    where: { reviewStatus: "APPROVED" },
    orderBy: { name: "asc" },
    select: {
      slug: true,
      name: true,
      country: true,
      dpiTier: true,
      dpiEvidence: { select: { category: true } },
    },
  });

  const total = sites.length;
  const byTier = (tier: DpiTier) => sites.filter((s) => s.dpiTier === tier);
  const withCategory = (cat: DpiCategory) =>
    sites.filter((s) => s.dpiEvidence.some((e) => e.category === cat)).length;

  return (
    <main id="main-content" className="mx-auto max-w-4xl px-5 pb-20 pt-10 sm:px-6">
      <h1 className="text-4xl font-semibold leading-tight text-blue-900 sm:text-5xl">
        Digital Preservation Index
      </h1>
      <p className="mt-5 max-w-2xl font-serif text-xl leading-relaxed text-neutral-800">
        Most heritage trackers tell you what a site is threatened by. This
        index asks a second question: if the worst happened, how much of the
        site has already been captured online?
      </p>
      <p className="mt-4 max-w-2xl leading-relaxed text-neutral-700">
        It is separate from threat status. A site can be Safe and thinly
        documented, or Critical Concern and extensively documented. The index
        measures what is <em>publicly findable</em>, not how important a site is
        or how well it is cared for.
      </p>

      {/* ---------- Five kinds of evidence ---------- */}
      <section className="mt-14" aria-labelledby="evidence-heading">
        <h2 id="evidence-heading" className="text-3xl font-semibold text-neutral-900">
          Five kinds of evidence
        </h2>
        <p className="mt-2 max-w-2xl text-neutral-700">
          Every site is checked against the same five categories. The bar shows
          how many of the {total} sites have at least one recorded item in each.
        </p>
        <ul className="mt-6 divide-y divide-neutral-200 border-y border-neutral-200">
          {CATEGORIES.map((cat) => {
            const n = withCategory(cat.key);
            return (
              <li
                key={cat.key}
                className="grid gap-x-8 gap-y-2 py-5 sm:grid-cols-[1fr_14rem]"
              >
                <div>
                  <h3 className="text-xl font-semibold text-neutral-900">
                    {cat.label}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-neutral-700">
                    {cat.what}
                  </p>
                </div>
                <div className="self-center">
                  <div
                    className="h-2.5 overflow-hidden rounded-full bg-neutral-200"
                    role="img"
                    aria-label={`${n} of ${total} sites have evidence in this category`}
                  >
                    <div
                      className="h-full rounded-full bg-blue-700"
                      style={{ width: `${total ? (n / total) * 100 : 0}%` }}
                    />
                  </div>
                  <p className="mt-1.5 text-sm text-neutral-700">
                    <span className="font-semibold tabular-nums text-neutral-900">
                      {n}
                    </span>{" "}
                    of {total} sites
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* ---------- Four tiers ---------- */}
      <section className="mt-14" aria-labelledby="tiers-heading">
        <h2 id="tiers-heading" className="text-3xl font-semibold text-neutral-900">
          Four tiers, no score
        </h2>
        <p className="mt-2 max-w-2xl text-neutral-700">
          Each site gets a descriptive tier based on how many of the five
          categories have substantive evidence. There is no number or formula.
          The evidence behind the tier is always shown on the site&rsquo;s page.
        </p>

        {total > 0 && (
          <div
            className="mt-6 flex h-4 w-full overflow-hidden rounded-full bg-neutral-200"
            role="img"
            aria-label={TIER_ORDER.map(
              (t) => `${DPI_TIER_META[t].label}: ${byTier(t).length}`,
            ).join(", ")}
          >
            {TIER_ORDER.map((tier) => {
              const n = byTier(tier).length;
              return n > 0 ? (
                <div
                  key={tier}
                  className="h-full border-r-2 border-background last:border-r-0"
                  style={{ width: `${(n / total) * 100}%`, background: TIER_SHADE[tier] }}
                />
              ) : null;
            })}
          </div>
        )}

        <div className="mt-6 space-y-4">
          {TIER_ORDER.map((tier) => {
            const list = byTier(tier);
            return (
              <article
                key={tier}
                className="rounded-xl border border-neutral-200 bg-white p-5"
              >
                <div className="flex items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="size-3.5 rounded-full border border-neutral-400"
                    style={{ background: TIER_SHADE[tier] }}
                  />
                  <h3 className="text-xl font-semibold text-neutral-900">
                    {DPI_TIER_META[tier].label}
                  </h3>
                  <span className="text-sm text-neutral-600">
                    {list.length} {list.length === 1 ? "site" : "sites"}
                  </span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-neutral-700">
                  {RULES[tier]}
                </p>
                {list.length > 0 && (
                  <details className="mt-3">
                    <summary className="cursor-pointer text-sm font-medium text-blue-700">
                      Show the {list.length} {list.length === 1 ? "site" : "sites"}
                    </summary>
                    <ul className="mt-3 grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
                      {list.map((s) => (
                        <li key={s.slug}>
                          <Link
                            href={`/sites/${s.slug}#digital-preservation`}
                            className="text-neutral-900 underline-offset-2 hover:underline"
                          >
                            {s.name}
                          </Link>{" "}
                          <span className="text-neutral-600">({s.country})</span>
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </article>
            );
          })}
        </div>
      </section>

      {/* ---------- Honest limits ---------- */}
      <section className="mt-14" aria-labelledby="limits-heading">
        <h2 id="limits-heading" className="text-3xl font-semibold text-neutral-900">
          What this does not tell you
        </h2>
        <ul className="mt-4 max-w-2xl list-disc space-y-3 pl-5 leading-relaxed text-neutral-800">
          <li>
            <strong>Public, not total.</strong> A low tier means little was
            findable online. It does not mean nothing exists. Museums, ministries
            and universities hold records that are not public.
          </li>
          <li>
            <strong>A judgment on top of a count.</strong> The tier is a
            triage label, not a formula, and a reviewer can place a site below
            what the count alone suggests. For example,{" "}
            <Link
              href="/sites/kathmandu-valley#digital-preservation"
              className="text-blue-700 underline-offset-2 hover:underline"
            >
              Kathmandu Valley
            </Link>{" "}
            has evidence in four categories but is rated Moderate, because its
            coverage is uneven and no public 3D models were found. The reason is
            written on the site&rsquo;s page.
          </li>
          <li>
            <strong>Only what was checked.</strong> Evidence counts only if the
            link was opened and the material was publicly viewable when it was
            reviewed. Things that could not be confirmed are not counted.
          </li>
          <li>
            <strong>A snapshot.</strong> New scans, tours and archives appear
            over time, so tiers can change when a site is reviewed again.
          </li>
        </ul>
        <p className="mt-6 text-sm text-neutral-600">
          The full rules for statuses and sources are on the{" "}
          <Link
            href="/methodology"
            className="text-blue-700 underline-offset-2 hover:underline"
          >
            Methodology
          </Link>{" "}
          page.
        </p>
      </section>
    </main>
  );
}
