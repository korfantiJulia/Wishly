import { ImageResponse } from "next/og";
import { LOGO_COLOR, LOGO_HEART_PATH } from "@/components/Logo";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** Home-screen icon for iPhone/iPad (iOS adds its own rounded corners). */
export default function AppleIcon() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: LOGO_COLOR,
      }}
    >
      <svg viewBox="0 0 32 32" width="170" height="170">
        <path d={LOGO_HEART_PATH} fill="#fdf6ec" />
      </svg>
    </div>,
    size,
  );
}
