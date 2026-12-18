import { ImageResponse } from "next/og"

export const socialImageSize = { width: 1200, height: 630 }
export const socialImageAlt = "MichiFlow, open data for clearer journeys across Tokyo"

export function renderSocialImage() {
  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          width: "100%",
          height: "100%",
          padding: 64,
          justifyContent: "space-between",
          alignItems: "center",
          backgroundColor: "#f2f7fc",
          color: "#142b45",
          fontFamily: "Arial, sans-serif",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", width: 710, gap: 24 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <div
              style={{
                display: "flex",
                width: 66,
                height: 66,
                alignItems: "center",
                justifyContent: "center",
                borderRadius: 16,
                backgroundColor: "#155eef",
                color: "#ffffff",
                fontSize: 34,
                fontWeight: 700,
              }}
            >
              M
            </div>
            <div style={{ fontSize: 42, fontWeight: 700 }}>MichiFlow</div>
          </div>
          <div style={{ color: "#155eef", fontSize: 18, fontWeight: 700 }}>
            TOKYO TRANSIT · ODPT OPEN DATA
          </div>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 52, fontWeight: 700, lineHeight: 1.12 }}>
            <span>Open data.</span>
            <span>Clearer journeys</span>
            <span>across Tokyo.</span>
          </div>
          <div style={{ color: "#52657a", fontSize: 21 }}>
            Public transportation information powered by open data.
          </div>
        </div>
        <div
          style={{
            display: "flex",
            width: 270,
            height: 430,
            flexDirection: "column",
            justifyContent: "center",
            gap: 38,
            padding: 28,
            border: "1px solid #d7e3f0",
            borderRadius: 24,
            backgroundColor: "#ffffff",
          }}
        >
          {["SHINJUKU", "TOKYO", "SHIBUYA"].map((station, index) => (
            <div key={station} style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <div
                style={{
                  display: "flex",
                  width: 22,
                  height: 22,
                  border: `5px solid ${index === 1 ? "#155eef" : "#79a7e8"}`,
                  borderRadius: 99,
                  backgroundColor: "#ffffff",
                }}
              />
              <div style={{ color: "#334b64", fontSize: 17, fontWeight: 700 }}>{station}</div>
            </div>
          ))}
        </div>
      </div>
    ),
    socialImageSize
  )
}