import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { weekdayOf } from "./content";
import { getWedding } from "./lib/supabase";

// The preview shown when the link is shared (Messenger, Viber, Facebook, search results).
// It's built from the saved names and date, so it stays right when they change.
export const alt = "Wedding invitation with the couple's names and date, beside the music box";
export const size = { width: 1200, height: 630 };
// JPEG, not ImageResponse's PNG: ~85 KB instead of ~700 KB, small enough for every chat app.
export const contentType = "image/jpeg";

const GOLD_DARK = "#7d5a2e";
const TAUPE = "#6f5a48";

/** A Google font as TrueType, cut down to just `text` so it stays small. */
async function googleFont(family: string, text: string) {
  const css = await (
    await fetch(`https://fonts.googleapis.com/css2?family=${family}&text=${encodeURIComponent(text)}`)
  ).text();
  const url = /src: url\((.+?)\) format\('(?:opentype|truetype)'\)/.exec(css)?.[1];
  if (!url) throw new Error(`No TrueType file for ${family}`);
  return (await fetch(url)).arrayBuffer();
}

export default async function OpenGraphImage() {
  const wedding = await getWedding();
  const { first, second } = wedding.couple;
  const kicker = "THE WEDDING OF";
  const date = `${weekdayOf(wedding)} · ${wedding.date.display}`.toUpperCase();
  const invite = "You’re invited";

  const photo = await readFile(join(process.cwd(), "public/music-box.jpg"));
  // If the fonts can't be fetched, the preview still renders in the default font.
  const fonts = await Promise.all([
    googleFont("Great+Vibes", `${first}&${second}`).then((data) => ({ name: "Great Vibes", data })),
    googleFont("Cormorant+Garamond:wght@500", kicker + date).then((data) => ({ name: "Cormorant", data })),
    googleFont("Cormorant+Garamond:ital,wght@1,400", invite).then((data) => ({
      name: "Cormorant Italic",
      data,
    })),
  ]).catch((error) => {
    console.error("Couldn't load the preview fonts:", error);
    return [];
  });

  const png = new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#f8f1e7" }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse needs a plain img */}
        <img
          src={`data:image/jpeg;base64,${photo.toString("base64")}`}
          alt=""
          width={630}
          height={630}
          style={{ objectFit: "cover" }}
        />
        <div style={{ flex: 1, display: "flex", padding: 28 }}>
          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              border: "2px solid rgba(185, 138, 76, 0.55)",
              borderRadius: 12,
              color: TAUPE,
              textAlign: "center",
            }}
          >
            <div style={{ fontFamily: "Cormorant", fontSize: 26, letterSpacing: 8, color: GOLD_DARK }}>
              {kicker}
            </div>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                marginTop: 18,
                fontFamily: "Great Vibes",
                fontSize: 92,
                lineHeight: 1.05,
                color: GOLD_DARK,
              }}
            >
              <span>{first}</span>
              <span style={{ fontSize: 64 }}>&</span>
              <span>{second}</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 26 }}>
              <div style={{ width: 70, height: 1, background: "#b98a4c" }} />
              <div style={{ width: 9, height: 9, background: "#b98a4c", transform: "rotate(45deg)" }} />
              <div style={{ width: 70, height: 1, background: "#b98a4c" }} />
            </div>
            <div style={{ marginTop: 24, fontFamily: "Cormorant", fontSize: 30, letterSpacing: 4 }}>{date}</div>
            <div style={{ marginTop: 14, fontFamily: "Cormorant Italic", fontSize: 32 }}>{invite}</div>
          </div>
        </div>
      </div>
    ),
    { ...size, fonts },
  );
  const jpeg = await sharp(Buffer.from(await png.arrayBuffer())).jpeg({ quality: 88, mozjpeg: true }).toBuffer();
  return new Response(new Uint8Array(jpeg), { headers: { "Content-Type": contentType } });
}
