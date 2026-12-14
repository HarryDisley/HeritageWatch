import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import type { Metadata } from "next";
import { truncate, shareMeta } from "@/lib/seo";
import {
  STATUS_META,
  STATUS_HEX,
  STATUS_TINT,
  CONFIDENCE_META,
  THREAT_CATEGORY_LABELS,
  DPI_TIER_META,
  SITE_TYPE_LABELS,
  formatDate,
} from "@/lib/display";

export const dynamic = "force-dynamic";

// One template for every site's profile page, rather than a separate
// hand-written page per site. Both Stonehenge and Ancient City of Aleppo
// render from this file today; adding a third approved site later means
// adding a dossier and re-running the importer, not writing a new page.
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const site = await prisma.site.findUnique({
    where: { slug },
    select: { name: true, country: true, significanceSummary: true, reviewStatus: true },
  });
  if (!site || site.reviewStatus !== "APPROVED") return {};
  return {
    title: `${site.name}: heritage status and threats`,
    description: truncate(site.significanceSummary),
    alternates: { canonical: `/sites/${slug}` },
    ...shareMeta(
      `${site.name}: heritage status and threats`,
      truncate(site.significanceSummary),
      `/sites/${slug}`,
    ),
  };
}

export default async function SiteProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const site = await prisma.site.findUnique({
    where: { slug },
    include: {
      statusEntries: { orderBy: { effectiveDate: "desc" } },
      threatCategories: {
        include: { sources: { include: { source: true } } },
      },
      events: {
        orderBy: { id: "asc" },
        include: { sources: { include: { source: true } } },
      },
      dpiEvidence: { include: { source: true } },
      sources: true,
      metadataSources: { include: { source: true } },
      images: { orderBy: { displayOrder: "asc" } },
      countries: { include: { country: true } },
      cases: { include: { case: true } },
    },
  });

  if (!site) notFound();

  const currentStatus = site.statusEntries[0] ?? null;
  const approvedCountries = site.countries.filter(
    (sc) => sc.country.reviewStatus === "APPROVED",
  );
  const approvedCases = site.cases.filter(
    (sc) => sc.case.reviewStatus === "APPROVED",
  );

  // A short list of source links, e.g. "Sources: UNESCO, ICOMOS".
  const sourceLinks = (
    links: { sourceId: string; source: { url: string; publisher: string } }[],
  ) =>
    links.length > 0 && (
      <p className="mt-2 text-xs text-neutral-600">
        Sources:{" "}
        {links.map((link, i) => (
          <span key={link.sourceId}>
            {i > 0 && ", "}
            <a
              href={link.source.url}
              className="text-blue-700 underline-offset-2 hover:underline"
            >
              {link.source.publisher}
            </a>
          </span>
        ))}
      </p>
    );

  const heroImage = site.images[0] ?? null;
  const moreImages = site.images.slice(1);

  return (
    <main id="main-content" className="mx-auto max-w-5xl px-5 pb-20 pt-8 sm:px-6">
      <Link
        href="/"
        className="text-sm font-medium text-blue-700 underline-offset-4 hover:underline"
      >
        &larr; All sites
      </Link>

      <header className="mt-5 max-w-3xl">
        <h1 className="text-4xl font-semibold leading-tight text-blue-900 sm:text-5xl">
          {site.name}
        </h1>
        <p className="mt-2 text-neutral-600">
          {site.region}, {site.country}
        </p>
      </header>

      {/* The status always sits next to its reasoning: colour, a text label,
          the confidence level, the date, and the rationale. */}
      {currentStatus && (
        <section
          aria-label="Current status"
          className="mt-6 max-w-3xl rounded-xl border border-neutral-200 border-l-[8px] p-5 sm:p-6"
          style={{
            borderLeftColor: STATUS_HEX[currentStatus.status],
            background: STATUS_TINT[currentStatus.status],
          }}
        >
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span
              className={`rounded-full border px-3.5 py-1 text-sm font-semibold ${STATUS_META[currentStatus.status].badgeClass}`}
            >
              {STATUS_META[currentStatus.status].label}
            </span>
            <span className="text-sm text-neutral-700">
              Confidence: {CONFIDENCE_META[currentStatus.confidence].label}
            </span>
            <span className="text-sm text-neutral-600">
              As of {formatDate(currentStatus.effectiveDate)}
            </span>
          </div>
          <p className="mt-4 font-serif text-[1.1rem] leading-relaxed text-neutral-800">
            {currentStatus.rationale}
          </p>
          <p className="mt-3 text-sm leading-relaxed text-neutral-600">
            {STATUS_META[currentStatus.status].description}{" "}
            {CONFIDENCE_META[currentStatus.confidence].description}{" "}
            <Link
              href="/methodology"
              className="text-blue-700 underline-offset-2 hover:underline"
            >
              How statuses are decided
            </Link>
          </p>
        </section>
      )}

      {heroImage && (
        <figure className="mt-8 overflow-hidden rounded-xl border border-neutral-200 bg-neutral-100">
          {/* eslint-disable-next-line @next/next/no-img-element --
              External Wikimedia Commons URLs: next/image's optimizer would
              need these domains allow-listed. We lazy-load and reserve the
              space instead, which avoids the page jumping as images arrive. */}
          <img
            src={heroImage.url}
            alt={heroImage.caption}
            loading="eager"
            decoding="async"
            className="aspect-[16/9] w-full object-cover"
          />
          <figcaption className="p-4 text-sm">
            <p className="text-neutral-800">{heroImage.caption}</p>
            <p className="mt-1 text-xs text-neutral-600">
              {heroImage.takenDateDisplay && <>Taken {heroImage.takenDateDisplay}. </>}
              {heroImage.credit}, {heroImage.license}.{" "}
              <a
                href={heroImage.sourceUrl}
                className="text-blue-700 underline-offset-2 hover:underline"
              >
                Source
              </a>
            </p>
          </figcaption>
        </figure>
      )}

      <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <div className="min-w-0 max-w-3xl">
          {site.isSerialComponent && site.serialComponentNote && (
            <div className="mb-8 rounded-lg border border-neutral-200 bg-white p-4 text-sm text-neutral-700">
              <strong>Part of a serial UNESCO listing</strong>
              {site.unescoListingName && <> ({site.unescoListingName})</>}.{" "}
              {site.serialComponentNote}
            </div>
          )}

          <section>
            <h2 className="text-2xl font-semibold text-neutral-900">Significance</h2>
            <p className="mt-3 font-serif text-[1.1rem] leading-[1.75] text-neutral-800">
              {site.significanceSummary}
            </p>
          </section>

          {site.threatCategories.length > 0 && (
            <section className="mt-12">
              <h2 className="text-2xl font-semibold text-neutral-900">Threats</h2>
              <div className="mt-4 space-y-4">
                {site.threatCategories.map((tc) => (
                  <div
                    key={tc.id}
                    className="rounded-xl border border-neutral-200 bg-white p-5"
                  >
                    <h3 className="text-lg font-semibold text-neutral-900">
                      {THREAT_CATEGORY_LABELS[tc.category]}
                    </h3>
                    <p className="mt-2 leading-relaxed text-neutral-800">
                      {tc.evidenceSummary}
                    </p>
                    <p className="mt-2 text-xs text-neutral-600">
                      First identified:{" "}
                      {tc.firstIdentifiedDate
                        ? formatDate(tc.firstIdentifiedDate)
                        : "not established"}
                      {tc.dateNote && <>. {tc.dateNote}</>}
                    </p>
                    {sourceLinks(tc.sources)}
                  </div>
                ))}
              </div>
            </section>
          )}

          {moreImages.length > 0 && (
            <section className="mt-12" aria-label="More images">
              <div className="grid gap-4 sm:grid-cols-2">
                {moreImages.map((image) => (
                  <figure
                    key={image.id}
                    className="overflow-hidden rounded-xl border border-neutral-200 bg-white"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- see above */}
                    <img
                      src={image.url}
                      alt={image.caption}
                      loading="lazy"
                      decoding="async"
                      className="aspect-[4/3] w-full bg-neutral-100 object-cover"
                    />
                    <figcaption className="p-3 text-sm">
                      <p className="text-neutral-800">{image.caption}</p>
                      <p className="mt-1 text-xs text-neutral-600">
                        {image.credit}, {image.license}.{" "}
                        <a
                          href={image.sourceUrl}
                          className="text-blue-700 underline-offset-2 hover:underline"
                        >
                          Source
                        </a>
                      </p>
                    </figcaption>
                  </figure>
                ))}
              </div>
            </section>
          )}

          {site.events.length > 0 && (
            <section className="mt-12">
              <h2 className="text-2xl font-semibold text-neutral-900">Timeline</h2>
              <ol className="mt-4 space-y-6 border-l-2 border-neutral-300 pl-6">
                {site.events.map((event) => (
                  <li key={event.id} className="relative">
                    <span
                      aria-hidden="true"
                      className="absolute -left-[1.95rem] top-1.5 size-3 rounded-full border-2 border-background bg-blue-700"
                    />
                    <div className="text-sm font-medium text-blue-800">
                      {event.dateDisplay === "not established"
                        ? "Date not established"
                        : event.dateDisplay}
                    </div>
                    <h3 className="mt-0.5 text-lg font-semibold text-neutral-900">
                      {event.title}
                    </h3>
                    <p className="mt-1 leading-relaxed text-neutral-800">
                      {event.description}
                    </p>
                    {sourceLinks(event.sources)}
                  </li>
                ))}
              </ol>
            </section>
          )}

          {site.dpiTier && (
            <section className="mt-12" id="digital-preservation">
              <h2 className="text-2xl font-semibold text-neutral-900">
                Digital preservation
              </h2>
              <p className="mt-3 leading-relaxed text-neutral-800">
                Overall coverage:{" "}
                <strong>{DPI_TIER_META[site.dpiTier].label}</strong>.{" "}
                {DPI_TIER_META[site.dpiTier].description}{" "}
                <Link
                  href="/dpi"
                  className="text-blue-700 underline-offset-2 hover:underline"
                >
                  How this is measured
                </Link>
              </p>
              {site.dpiCoverageNote && (
                <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                  {site.dpiCoverageNote}
                </p>
              )}
              <ul className="mt-4 space-y-3">
                {site.dpiEvidence.map((ev) => (
                  <li
                    key={ev.id}
                    className="rounded-xl border border-neutral-200 bg-white p-4 text-sm"
                  >
                    <div className="font-semibold text-neutral-900">
                      {ev.category
                        .toLowerCase()
                        .replace(/_/g, " ")
                        .replace(/^\w|\s\w/g, (c) => c.toUpperCase())}
                    </div>
                    <p className="mt-1 leading-relaxed text-neutral-800">
                      {ev.description}
                    </p>
                    {ev.url && (
                      <a
                        href={ev.url}
                        className="mt-1 inline-block text-blue-700 underline-offset-2 hover:underline"
                      >
                        View source
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {site.statusEntries.length > 1 && (
            <section className="mt-12">
              <h2 className="text-2xl font-semibold text-neutral-900">
                Status history
              </h2>
              <p className="mt-2 text-sm text-neutral-600">
                Standing keeps every past status on record instead of
                overwriting it. Newest first.
              </p>
              <ol className="mt-4 space-y-2">
                {site.statusEntries.map((s, i) => (
                  <li
                    key={s.id}
                    className="flex flex-wrap items-center gap-3 rounded-lg border border-neutral-200 bg-white p-3 text-sm"
                  >
                    <span
                      className={`rounded-full border px-3 py-1 font-medium ${STATUS_META[s.status].badgeClass}`}
                    >
                      {STATUS_META[s.status].label}
                    </span>
                    <span className="text-neutral-700">
                      {formatDate(s.effectiveDate)}
                    </span>
                    {i === 0 && (
                      <span className="text-neutral-600">Current</span>
                    )}
                  </li>
                ))}
              </ol>
            </section>
          )}

          {(approvedCountries.length > 0 || approvedCases.length > 0) && (
            <section className="mt-12">
              <h2 className="text-2xl font-semibold text-neutral-900">
                Law and commitments
              </h2>
              <ul className="mt-3 space-y-2">
                {approvedCountries.map(({ country }) => (
                  <li key={country.id}>
                    Treaty record for{" "}
                    <Link
                      href={`/countries/${country.slug}`}
                      className="font-medium text-blue-700 underline-offset-2 hover:underline"
                    >
                      {country.name}
                    </Link>
                  </li>
                ))}
                {approvedCases.map(({ case: c }) => (
                  <li key={c.id}>
                    Related case:{" "}
                    <Link
                      href={`/casebook/${c.slug}`}
                      className="font-medium text-blue-700 underline-offset-2 hover:underline"
                    >
                      {c.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {site.sources.length > 0 && (
            <section className="mt-12 border-t border-neutral-300 pt-8">
              <h2 className="text-2xl font-semibold text-neutral-900">Sources</h2>
              <ul className="mt-3 space-y-2 text-sm">
                {site.sources.map((s) => (
                  <li key={s.id}>
                    <a
                      href={s.url}
                      className="text-blue-700 underline-offset-2 hover:underline"
                    >
                      {s.title}
                    </a>{" "}
                    <span className="text-neutral-600">
                      ({s.publisher})
                      {s.reliabilityNote && (
                        <span className="text-amber-800"> Flagged: context only</span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        {/* Quick facts. Sticks to the top on wide screens while you scroll. */}
        <aside aria-label="Quick facts" className="lg:sticky lg:top-20 lg:self-start">
          <dl className="space-y-4 rounded-xl border border-neutral-200 bg-white p-5 text-sm">
            <div>
              <dt className="text-neutral-600">Type</dt>
              <dd className="font-medium text-neutral-900">
                {SITE_TYPE_LABELS[site.siteType]}
              </dd>
            </div>
            {site.unescoId && (
              <div>
                <dt className="text-neutral-600">UNESCO World Heritage</dt>
                <dd className="font-medium text-neutral-900">
                  Property #{site.unescoId}
                  {site.inscriptionYear && <>, inscribed {site.inscriptionYear}</>}
                </dd>
              </div>
            )}
            {site.threatCategories.length > 0 && (
              <div>
                <dt className="text-neutral-600">Documented threats</dt>
                <dd className="mt-1 flex flex-wrap gap-1.5">
                  {site.threatCategories.map((tc) => (
                    <span
                      key={tc.id}
                      className="rounded-full border border-neutral-300 px-2.5 py-0.5 text-xs text-neutral-800"
                    >
                      {THREAT_CATEGORY_LABELS[tc.category]}
                    </span>
                  ))}
                </dd>
              </div>
            )}
            {site.dpiTier && (
              <div>
                <dt className="text-neutral-600">Digital documentation</dt>
                <dd className="font-medium text-neutral-900">
                  <a
                    href="#digital-preservation"
                    className="text-blue-700 underline-offset-2 hover:underline"
                  >
                    {DPI_TIER_META[site.dpiTier].label}
                  </a>
                </dd>
              </div>
            )}
            <div>
              <dt className="text-neutral-600">Map position</dt>
              <dd className="text-neutral-900">
                {site.latitude.toFixed(3)}, {site.longitude.toFixed(3)}
                {site.coordinateNote && (
                  <span className="mt-1 block text-xs leading-relaxed text-neutral-600">
                    A practical single-point reference, not the full boundary.
                  </span>
                )}
              </dd>
            </div>
          </dl>
        </aside>
      </div>
    </main>
  );
}
