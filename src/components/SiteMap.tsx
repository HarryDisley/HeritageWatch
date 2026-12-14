"use client";

// This module is only ever loaded in the browser in the first place - see
// SiteMapLoader.tsx, which uses next/dynamic with ssr:false specifically
// because leaflet touches `window` at import time, not just render time.
import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Popup,
  GeoJSON,
  AttributionControl,
  ZoomControl,
  useMap,
} from "react-leaflet";
import type { GeoJSON as LeafletGeoJSON, Layer, PathOptions, StyleFunction } from "leaflet";
import type { Feature, FeatureCollection, Geometry } from "geojson";
import Link from "next/link";
import "leaflet/dist/leaflet.css";
import { STATUS_META, STATUS_HEX } from "@/lib/display";
import type { SiteStatus, ThreatCategoryType } from "@prisma/client";
import type { RegionGroup } from "@/lib/regions";

export type MapSite = {
  slug: string;
  name: string;
  country: string;
  latitude: number;
  longitude: number;
  status: SiteStatus | null;
  // Used by the homepage filters, not by the map itself.
  regionGroup: RegionGroup;
  threats: ThreatCategoryType[];
};

type CountryProperties = { name: string; iso_a2: string };

// The country shapes stay nearly invisible by default - they exist so we
// can detect which country the mouse is over and darken it, while the
// visible terrain "look" comes from the Esri tile layers below. A visible
// (if subtle) stroke is drawn here rather than relying only on the Esri
// reference layer's own borders, so the outlines stay crisp at every zoom
// level instead of depending on how that raster tile happens to render.
const DEFAULT_COUNTRY_STYLE: PathOptions = {
  fillOpacity: 0.01,
  fillColor: "#16615a",
  color: "#47524e",
  weight: 0.6,
  opacity: 0.35,
};

const HOVER_COUNTRY_STYLE: PathOptions = {
  fillColor: "#16615a",
  fillOpacity: 0.12,
  color: "#16615a",
  weight: 1.2,
  opacity: 0.8,
};

// Defined outside the component (never recreated) so react-leaflet's
// GeoJSON layer sees a stable function reference - otherwise every render
// would hand it a "new" style function and it would re-style all ~177
// country polygons instead of just the one being hovered.
const countryStyle: StyleFunction<CountryProperties> = () => DEFAULT_COUNTRY_STYLE;

// Leaflet only notices the browser WINDOW resizing, not its own container
// changing size. When the side panel collapses or opens, the map's container
// grows or shrinks, so this watches the container and tells Leaflet to
// redraw to the new size (otherwise you would see grey, unloaded strips).
function ResizeWatcher() {
  const map = useMap();
  useEffect(() => {
    const el = map.getContainer();
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(el);
    return () => observer.disconnect();
  }, [map]);
  return null;
}

export default function SiteMap({ sites }: { sites: MapSite[] }) {
  const [countries, setCountries] = useState<FeatureCollection | null>(null);
  const geoJsonRef = useRef<LeafletGeoJSON | null>(null);

  useEffect(() => {
    fetch("/data/world-countries.geojson")
      .then((res) => res.json())
      .then((data: FeatureCollection) => setCountries(data))
      .catch((err) => console.error("Failed to load country boundaries:", err));
  }, []);

  // The hover darken effect is applied directly to the Leaflet layer here,
  // not through React state - there's no info card to show anymore, so
  // nothing about this needs to trigger a React re-render. That also keeps
  // hovering cheap: moving the mouse across the map no longer re-renders
  // this component at all.
  const onEachFeature = useCallback(
    (_feature: Feature<Geometry, CountryProperties>, layer: Layer) => {
      layer.on({
        mouseover: () => (layer as LeafletGeoJSON).setStyle(HOVER_COUNTRY_STYLE),
        mouseout: () => geoJsonRef.current?.resetStyle(layer as never),
      });
    },
    [],
  );

  // Phones show the whole world at zoom 2; larger screens start at zoom 3.
  // (Read once on first render: this component only ever runs in the browser.)
  const [startZoom] = useState(() => (window.innerWidth < 640 ? 2 : 3));

  return (
    <MapContainer
      center={[22, 12]}
      zoom={startZoom}
      minZoom={2}
      // Safe now that the map lives in its own panel rather than inside a
      // scrolling page: the mouse wheel zooms the map without hijacking
      // page scroll.
      scrollWheelZoom
      inertia={false}
      attributionControl={false}
      zoomControl={false}
      // Web Mercator has no tiles beyond ~85N/S, so latitude is capped; the
      // longitude is unrestricted so panning east/west wraps continuously.
      maxBounds={[
        [-85.06, -Infinity],
        [85.06, Infinity],
      ]}
      maxBoundsViscosity={1}
      // Tiles repeat as you pan, but our country shapes and markers exist
      // once; worldCopyJump snaps the view back to the copy that has them.
      worldCopyJump
      className="h-full w-full bg-[#8fb8cf]"
    >
      <ResizeWatcher />
      <ZoomControl position="bottomright" />
      {/* Esri's colour relief map (no API key needed), with borders and
          place names on top. Its native detail stops at zoom 8; Leaflet
          scales it up beyond that. The slight saturation drop (see
          .map-tint in globals.css) keeps it rich but lets the status
          markers stay the brightest things on the map. */}
      <TileLayer
        className="map-tint"
        url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Physical_Map/MapServer/tile/{z}/{y}/{x}"
        attribution="Esri"
        maxNativeZoom={8}
        maxZoom={13}
      />
      <TileLayer
        url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"
        maxNativeZoom={8}
        maxZoom={13}
      />
      <AttributionControl position="bottomright" prefix={false} />
      {countries && (
        <GeoJSON
          ref={geoJsonRef}
          data={countries}
          style={countryStyle}
          onEachFeature={onEachFeature}
        />
      )}
      {sites.map((site) => (
        <Fragment key={site.slug}>
          {site.status === "CRITICAL_CONCERN" && (
            // A pulsing ring under Critical Concern markers (see
            // .marker-critical in globals.css). Not clickable itself.
            <CircleMarker
              center={[site.latitude, site.longitude]}
              radius={14}
              interactive={false}
              pane="markerPane"
              pathOptions={{
                color: STATUS_HEX.CRITICAL_CONCERN,
                fill: false,
                className: "marker-critical",
              }}
            />
          )}
          <CircleMarker
            center={[site.latitude, site.longitude]}
            radius={site.status === "CRITICAL_CONCERN" ? 10 : 8}
            // markerPane keeps markers above the country shapes, which load
            // a moment later and would otherwise swallow clicks.
            pane="markerPane"
            pathOptions={{
              color: "#ffffff",
              weight: 3,
              fillColor: site.status ? STATUS_HEX[site.status] : "#9ca3af",
              fillOpacity: 1,
            }}
          >
            <Popup>
              <div className="text-sm">
                <div className="font-serif text-base font-semibold leading-snug text-neutral-900">
                  {site.name}
                </div>
                <div className="text-neutral-600">{site.country}</div>
                {site.status && (
                  <div
                    className={`mt-2 inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STATUS_META[site.status].badgeClass}`}
                  >
                    {STATUS_META[site.status].label}
                  </div>
                )}
                <div>
                  <Link
                    href={`/sites/${site.slug}`}
                    className="mt-2 inline-block font-medium text-blue-700 hover:underline"
                  >
                    Read the profile &rarr;
                  </Link>
                </div>
              </div>
            </Popup>
          </CircleMarker>
        </Fragment>
      ))}
    </MapContainer>
  );
}
