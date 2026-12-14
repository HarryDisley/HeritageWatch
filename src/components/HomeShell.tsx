"use client";

// The home page: a side panel (what Standing is, the status bar, filters,
// the list of sites) next to the map.
//
// Design decision, in plain terms: before, the map was full-screen and
// everything else hid in a slide-out drawer, so a first-time visitor saw a
// map with no explanation. Now the explanation, the filters and the list sit
// beside the map on large screens. On phones there isn't room for both, so
// the panel and the map take turns, with a button to switch between them.
//
// The map is always kept mounted underneath (the panel just covers it on
// phones). A hidden map would be created at zero size and render grey.
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import SiteMap from "./SiteMapLoader";
import type { MapSite } from "./SiteMap";
import { STATUS_META, STATUS_HEX, STATUS_TINT } from "@/lib/display";
import SiteFilters, { EMPTY_FILTERS, type Filters } from "./SiteFilters";
import type { SiteStatus } from "@prisma/client";

const STATUS_ORDER: SiteStatus[] = [
  "SAFE",
  "MODERATE_CONCERN",
  "HIGH_CONCERN",
  "CRITICAL_CONCERN",
];

export default function HomeShell({ sites }: { sites: MapSite[] }) {
  const [view, setView] = useState<"panel" | "map">("panel");
  // Tablet-width and larger screens only: whether the side panel is folded away.
  const [collapsed, setCollapsed] = useState(false);
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);

  // Counts per status for the whole dataset (not the filtered one), so the
  // bar always shows the full picture and doubles as the status filter.
  const counts = useMemo(() => {
    const c: Record<SiteStatus, number> = {
      SAFE: 0,
      MODERATE_CONCERN: 0,
      HIGH_CONCERN: 0,
      CRITICAL_CONCERN: 0,
    };
    for (const site of sites) if (site.status) c[site.status] += 1;
    return c;
  }, [sites]);

  // Within one group (e.g. two statuses) a site matches if it fits ANY of
  // them; across groups (status AND threat AND region AND search) it must
  // fit ALL of them. An empty group means "no restriction".
  const visibleSites = useMemo(() => {
    const q = filters.query.trim().toLowerCase();
    return sites.filter((site) => {
      if (q && !`${site.name} ${site.country}`.toLowerCase().includes(q)) return false;
      if (filters.statuses.length > 0 && (!site.status || !filters.statuses.includes(site.status))) return false;
      if (filters.threats.length > 0 && !filters.threats.some((t) => site.threats.includes(t))) return false;
      if (filters.region && site.regionGroup !== filters.region) return false;
      return true;
    });
  }, [sites, filters]);

  // Stops the page behind the map from rubber-banding (see globals.css).
  useEffect(() => {
    document.body.classList.add("map-fullscreen");
    return () => document.body.classList.remove("map-fullscreen");
  }, []);

  const toggleStatus = (status: SiteStatus) =>
    setFilters((f) => ({
      ...f,
      statuses: f.statuses.includes(status)
        ? f.statuses.filter((s) => s !== status)
        : [...f.statuses, status],
    }));

  const total = sites.length;

  return (
    <div className="fixed inset-x-0 bottom-0 top-14">
      {/* ---------- Map (always mounted) ---------- */}
      <div
        className={`absolute inset-0 ${collapsed ? "md:left-0" : "md:left-[22rem] lg:left-[26rem]"}`}
      >
        <SiteMap sites={visibleSites} />

        {/* Legend on the map itself, so the colours are explained even when
            the panel is hidden on a phone. */}
        <ul
          aria-label="Map legend"
          className="absolute bottom-8 left-3 z-[1000] space-y-1 rounded-lg border border-neutral-200 bg-white/95 px-3 py-2 text-xs text-neutral-800 shadow-sm backdrop-blur"
        >
          {STATUS_ORDER.map((status) => (
            <li key={status} className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="inline-block size-2.5 rounded-full"
                style={{ background: STATUS_HEX[status] }}
              />
              {STATUS_META[status].label}
            </li>
          ))}
        </ul>
      </div>

      {/* ---------- Panel ---------- */}
      <div
        id="main-content"
        tabIndex={-1}
        className={`absolute inset-y-0 left-0 z-[1100] w-full overflow-y-auto border-r border-neutral-200 bg-background md:w-[22rem] lg:w-[26rem] ${
          view === "map" ? "max-md:hidden" : ""
        } ${collapsed ? "md:hidden" : "md:block"}`}
      >
        <div className="pb-28 md:pb-8">
         <div className="bg-gradient-to-b from-blue-100 to-background px-5 pb-6 pt-7">
          <h1 className="text-[2rem] font-semibold leading-tight text-blue-900">
            Where the world&rsquo;s heritage stands
          </h1>
          <p className="mt-3 font-serif text-[1.1rem] leading-relaxed text-neutral-800">
            The documented condition of {total} cultural heritage sites, the
            treaties meant to protect them, and the cases that test those
            promises. Every status links to its sources. None is a prediction
            or a score.
          </p>
          <p className="mt-2 text-sm">
            <Link
              href="/methodology"
              className="font-medium text-blue-700 underline-offset-4 hover:underline"
            >
              How statuses are decided
            </Link>
          </p>
         </div>
         <div className="px-5">

          {/* ---- Status bar: the tally AND the status filter ---- */}
          <section aria-label="Sites by status" className="mt-2">
            <div
              className="flex h-3 w-full overflow-hidden rounded-full bg-neutral-200"
              aria-hidden="true"
            >
              {STATUS_ORDER.map((status) =>
                counts[status] > 0 ? (
                  <div
                    key={status}
                    className="h-full cursor-pointer border-r-2 border-background last:border-r-0"
                    style={{
                      width: `${(counts[status] / Math.max(total, 1)) * 100}%`,
                      background: STATUS_HEX[status],
                      opacity:
                        filters.statuses.length === 0 ||
                        filters.statuses.includes(status)
                          ? 1
                          : 0.25,
                    }}
                    onClick={() => toggleStatus(status)}
                  />
                ) : null,
              )}
            </div>
            <ul className="mt-3 grid grid-cols-2 gap-2">
              {STATUS_ORDER.map((status) => {
                const on = filters.statuses.includes(status);
                return (
                  <li key={status}>
                    <button
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggleStatus(status)}
                      style={{ background: STATUS_TINT[status] }}
                      className={`flex w-full items-center gap-2.5 rounded-lg border-2 px-3 py-2.5 text-left text-sm transition-colors ${
                        on
                          ? "border-neutral-900"
                          : "border-transparent hover:border-neutral-400"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="size-3 shrink-0 rounded-full"
                        style={{ background: STATUS_HEX[status] }}
                      />
                      <span className="min-w-0 flex-1 leading-tight text-neutral-800">
                        {STATUS_META[status].label}
                      </span>
                      <span className="font-semibold tabular-nums text-neutral-900">
                        {counts[status]}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          <div className="mt-6">
            <SiteFilters
              filters={filters}
              onChange={setFilters}
              shown={visibleSites.length}
              total={total}
            />
          </div>

          {/* ---- The list ---- */}
          <h2 className="mt-7 text-xl font-semibold text-neutral-900">
            Sites
          </h2>
          <ul className="mt-2 divide-y divide-neutral-200 border-y border-neutral-200">
            {visibleSites.map((site) => (
              <li key={site.slug}>
                <Link
                  href={`/sites/${site.slug}`}
                  className="group flex items-start gap-3 py-3"
                >
                  <span
                    aria-hidden="true"
                    className="mt-1.5 size-3 shrink-0 rounded-full"
                    style={{
                      background: site.status
                        ? STATUS_HEX[site.status]
                        : "#98a39b",
                    }}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium leading-snug text-neutral-900 group-hover:underline">
                      {site.name}
                    </span>
                    <span className="block text-sm text-neutral-600">
                      {site.country}
                      {site.status && (
                        <>
                          {" "}
                          <span aria-hidden="true">&middot;</span>{" "}
                          {STATUS_META[site.status].label}
                        </>
                      )}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
            {total === 0 && (
              <li className="py-3 text-sm text-neutral-600">
                No sites in the database yet.
              </li>
            )}
            {total > 0 && visibleSites.length === 0 && (
              <li className="py-3 text-sm text-neutral-600">
                No sites match these filters. Try clearing one.
              </li>
            )}
          </ul>

          {/* ---- Beyond sites ---- */}
          <div className="mt-8 grid gap-3">
            <Link
              href="/countries"
              className="rounded-lg border border-blue-200 bg-blue-50 p-4 transition-colors hover:border-blue-700 hover:bg-blue-100"
            >
              <span className="block font-serif text-lg font-semibold text-neutral-900">
                Countries
              </span>
              <span className="mt-1 block text-sm text-neutral-600">
                Which heritage treaties each country has joined, with a link to
                the official register for every entry.
              </span>
            </Link>
            <Link
              href="/casebook"
              className="rounded-lg border border-blue-200 bg-blue-50 p-4 transition-colors hover:border-blue-700 hover:bg-blue-100"
            >
              <span className="block font-serif text-lg font-semibold text-neutral-900">
                Casebook
              </span>
              <span className="mt-1 block text-sm text-neutral-600">
                Plain-language summaries of cases where heritage and law meet.
              </span>
            </Link>
            <Link
              href="/dpi"
              className="rounded-lg border border-blue-200 bg-blue-50 p-4 transition-colors hover:border-blue-700 hover:bg-blue-100"
            >
              <span className="block font-serif text-lg font-semibold text-neutral-900">
                Digital Preservation Index
              </span>
              <span className="mt-1 block text-sm text-neutral-600">
                How well each site has been documented online, in case the
                worst happens.
              </span>
            </Link>
          </div>
         </div>
        </div>
      </div>

      {/* Small arrow tab on the panel's edge: collapses or reopens the panel.
          It sits outside the map so nothing can cover it. */}
      <button
        type="button"
        onClick={() => setCollapsed((c) => !c)}
        aria-expanded={!collapsed}
        aria-controls="main-content"
        aria-label={collapsed ? "Show side panel" : "Hide side panel"}
        title={collapsed ? "Show side panel" : "Hide side panel"}
        className={`absolute top-1/2 z-[1250] hidden h-16 w-7 -translate-y-1/2 items-center justify-center rounded-r-lg border border-l-0 border-neutral-300 bg-white text-neutral-800 shadow-lg hover:bg-blue-50 md:flex ${
          collapsed ? "left-0" : "md:left-[22rem] lg:left-[26rem]"
        }`}
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.25"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className={collapsed ? "rotate-180" : ""}
        >
          <path d="M10 3 5 8l5 5" />
        </svg>
      </button>

      {/* ---------- Phone-only switch between panel and map ---------- */}
      <button
        type="button"
        onClick={() => setView(view === "map" ? "panel" : "map")}
        className="fixed bottom-5 left-1/2 z-[1300] -translate-x-1/2 rounded-full bg-neutral-900 px-5 py-3 text-sm font-medium text-white shadow-lg md:hidden"
      >
        {view === "map" ? "Show list and filters" : "Show map"}
      </button>
    </div>
  );
}
