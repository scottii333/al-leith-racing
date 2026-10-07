import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { ImageResponse } from "next/og";

/**
 * The picture shown when a link to any page is shared (WhatsApp, X, Facebook,
 * LinkedIn…): the crest on old-money white over the footer's navy, with the
 * brand name. Built once when the site is built. It uses only the brand name,
 * which is written the same in both languages.
 */
export const alt = "Al Leith Racing — thoroughbred racing stables";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage() {
  const logo = await readFile(join(process.cwd(), "public", "leith-logo.png"));
  const src = `data:image/png;base64,${logo.toString("base64")}`;

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "column",
        gap: 40,
        background: "#0b1830",
        color: "#fdfbf6",
      }}
    >
      <div
        style={{
          display: "flex",
          padding: 28,
          background: "#fdfbf6",
        }}
      >
        { }
        <img src={src} width={220} height={220} alt="" />
      </div>
      <div
        style={{
          display: "flex",
          fontSize: 84,
          letterSpacing: 8,
          textTransform: "uppercase",
          fontWeight: 700,
        }}
      >
        Al Leith Racing
      </div>
      <div
        style={{
          display: "flex",
          fontSize: 30,
          letterSpacing: 6,
          textTransform: "uppercase",
          color: "#c8605c",
        }}
      >
        Thoroughbred Racing Stables
      </div>
    </div>,
    size,
  );
}
