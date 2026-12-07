import { ImageResponse } from "next/og";

// Renders the brand mark as the app's favicon (/icon) inside a crisp
// white rounded badge so both the #7c04fb mark and its three white
// dots stay sharp on light and dark browser tabs.

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

const LOGO_DATA_URI =
  "data:image/png;base64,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";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#ffffff",
          borderRadius: 7,
          padding: 3,
        }}
      >
        <img
          src={LOGO_DATA_URI}
          width={26}
          height={26}
          alt=""
          style={{ objectFit: "contain" }}
        />
      </div>
    ),
    { ...size },
  );
}
