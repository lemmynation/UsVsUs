import { ImageResponse } from "next/og";

/** Home-screen icon for iPhones (they ignore SVG icons). Same design as app/icon.svg. */
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(110deg, #ff7ab7 50%, #40befd 50%)",
      }}
    >
      <div
        style={{
          width: 112,
          height: 112,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 56,
          background: "#ffdc3a",
          border: "10px solid #140d20",
          color: "#140d20",
          fontSize: 54,
          fontWeight: 800,
          fontFamily: "sans-serif",
          paddingBottom: 6,
        }}
      >
        vs
      </div>
    </div>,
    size,
  );
}
