import { ImageResponse } from "next/og";

// The picture shown when a Standing link is shared in a message or on social
// media. Next.js builds it on demand from this code, so there is no image file
// to keep up to date.
export const alt = "Standing: an atlas of heritage, law and state commitments";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const STATUS = ["#12a150", "#f5c400", "#f26a0a", "#b5123e"];

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#f3f5f2",
          padding: "72px 80px",
          color: "#141c1b",
        }}
      >
        <div style={{ display: "flex", gap: 10 }}>
          {STATUS.map((c) => (
            <div
              key={c}
              style={{ width: 120, height: 14, borderRadius: 7, background: c }}
            />
          ))}
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 132, fontWeight: 700, letterSpacing: -4 }}>
            Standing
          </div>
          <div
            style={{ fontSize: 44, lineHeight: 1.25, color: "#343e3b", marginTop: 8, maxWidth: 900 }}
          >
            An atlas of heritage, law and state commitments
          </div>
        </div>
        <div style={{ fontSize: 30, color: "#16615a" }}>standingatlas.org</div>
      </div>
    ),
    { ...size },
  );
}
