"use client";

// The search box and filter controls in the homepage panel. (Status is
// filtered by the clickable status bar above this, in HomeShell.)
//
// This component is "controlled": it owns no state of its own. The parent
// (HomeShell) holds the current filters and passes them in, along with
// functions to change them. That way the map, the list and these controls
// can never disagree about what is selected.
import { THREAT_CATEGORY_LABELS } from "@/lib/display";
import { REGION_GROUPS } from "@/lib/regions";
import type { SiteStatus, ThreatCategoryType } from "@prisma/client";

export type Filters = {
  query: string;
  statuses: SiteStatus[];
  threats: ThreatCategoryType[];
  region: string; // "" means all regions
};

export const EMPTY_FILTERS: Filters = {
  query: "",
  statuses: [],
  threats: [],
  region: "",
};

const THREAT_ORDER: ThreatCategoryType[] = [
  "ARMED_CONFLICT",
  "NATURAL_DISASTER",
  "ENVIRONMENTAL_CLIMATE",
  "CONSERVATION_STRUCTURAL",
];

// Adds the value if it isn't in the list, removes it if it is.
function toggle<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

export function hasActiveFilters(f: Filters): boolean {
  return (
    f.query.trim() !== "" ||
    f.statuses.length > 0 ||
    f.threats.length > 0 ||
    f.region !== ""
  );
}

export default function SiteFilters({
  filters,
  onChange,
  shown,
  total,
}: {
  filters: Filters;
  onChange: (next: Filters) => void;
  shown: number;
  total: number;
}) {
  return (
    <section aria-label="Search and filter sites">
      <label htmlFor="site-search" className="sr-only">
        Search sites by name or country
      </label>
      <input
        id="site-search"
        type="search"
        value={filters.query}
        onChange={(e) => onChange({ ...filters, query: e.target.value })}
        placeholder="Search by site or country"
        className="w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-500 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-200"
      />

      <fieldset className="mt-4">
        <legend className="text-sm font-medium text-neutral-800">
          Threat type
        </legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {THREAT_ORDER.map((threat) => {
            const on = filters.threats.includes(threat);
            return (
              <button
                key={threat}
                type="button"
                aria-pressed={on}
                onClick={() =>
                  onChange({ ...filters, threats: toggle(filters.threats, threat) })
                }
                className={`min-h-9 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                  on
                    ? "border-blue-700 bg-blue-700 text-white"
                    : "border-neutral-300 bg-white text-neutral-700 hover:border-neutral-400 hover:bg-neutral-50"
                }`}
              >
                {THREAT_CATEGORY_LABELS[threat]}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="mt-4">
        <label
          htmlFor="region-filter"
          className="text-sm font-medium text-neutral-800"
        >
          Region
        </label>
        <select
          id="region-filter"
          value={filters.region}
          onChange={(e) => onChange({ ...filters, region: e.target.value })}
          className="mt-2 w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-200"
        >
          <option value="">All regions</option>
          {REGION_GROUPS.map((region) => (
            <option key={region} value={region}>
              {region}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-4 flex items-center justify-between text-sm text-neutral-600">
        {/* aria-live makes screen readers announce the new count when the
            filters change, so the result isn't only visible on screen. */}
        <span aria-live="polite">
          Showing {shown} of {total} sites
        </span>
        {hasActiveFilters(filters) && (
          <button
            type="button"
            onClick={() => onChange(EMPTY_FILTERS)}
            className="font-medium text-blue-700 underline-offset-4 hover:underline"
          >
            Clear filters
          </button>
        )}
      </div>
    </section>
  );
}
