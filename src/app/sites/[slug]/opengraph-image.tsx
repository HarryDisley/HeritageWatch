import { ImageResponse } from "next/og";
import { prisma } from "@/lib/prisma";
import { STATUS_META, STATUS_HEX } from "@/lib/display";

// Share picture for one site: its name, country, and current status in the
// status colour (with the status written out, never colour alone).
export const alt = "Heritage site status on Standing";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamic = "force-dynamic";

export default async function SiteOpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const site = await prisma.site.findUnique({
    where: { slug },
    select: {
      name: true,
      country: true,
      reviewStatus: true,
      statusEntries: { orderBy: { effectiveDate: "desc" }, take: 1 },
    },
  });

  const approved = site && site.reviewStatus === "APPROVED";
  const status = approved ? site.statusEntries[0]?.status : undefined;
  const name = approved ? site.name : "Standing";
  const color = status ? STATUS_HEX[status] : "#16615a";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "#f3f5f2",
          color: "#141c1b",
        }}
      >
        <div style={{ width: 28, height: "100%", background: color }} />
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: "64px 72px",
          }}
        >
          <div style={{ fontSize: 36, fontWeight: 700 }}>Standing</div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div
              style={{
                fontSize: name.length > 40 ? 68 : 88,
                fontWeight: 700,
                lineHeight: 1.08,
                letterSpacing: -2,
              }}
            >
              {name}
            </div>
            {approved && (
              <div style={{ fontSize: 38, color: "#47524e", marginTop: 18 }}>
                {site.country}
              </div>
            )}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            {status && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 14,
                  background: "#ffffff",
                  border: `3px solid ${color}`,
                  borderRadius: 999,
                  padding: "10px 26px",
                  fontSize: 34,
                  fontWeight: 700,
                }}
              >
                <div style={{ width: 22, height: 22, borderRadius: 11, background: color }} />
                {STATUS_META[status].label}
              </div>
            )}
            <div style={{ fontSize: 28, color: "#16615a" }}>standingatlas.org</div>
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
