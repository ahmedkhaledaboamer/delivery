import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import opentype from "opentype.js";
import { getDictionary } from "@/i18n";
import { hasLocale, type Locale } from "@/i18n/config";

/*
 * Share image (Open Graph / X) for every page under /en and /ar, generated at build time: 1200 × 630.
 * Readex Pro (SIL Open Font License, in assets/fonts) covers both Latin and Arabic.
 */

const size = { width: 1200, height: 630 };

const png = (data: Buffer) => `data:image/png;base64,${data.toString("base64")}`;
const parseFont = (data: Buffer) => opentype.parse(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer);

// Assets don't depend on the request: read them once. Literal paths keep the build's file tracing narrow.
const [regular, semibold, mark, wordmark, scooter] = await Promise.all([
  readFile(join(process.cwd(), "assets/fonts/ReadexPro-Regular.ttf")),
  readFile(join(process.cwd(), "assets/fonts/ReadexPro-SemiBold.ttf")),
  readFile(join(process.cwd(), "public/images/logo-mark.png")).then(png),
  readFile(join(process.cwd(), "public/images/logo-wordmark-light.png")).then(png),
  readFile(join(process.cwd(), "public/images/scooter.png")).then(png),
]);

// Same fonts, parsed for measuring Arabic words (see <Words>).
const measure = { 400: parseFont(regular), 600: parseFont(semibold) };

type Params = { lang: string };

/**
 * Text for the image. The renderer (Satori) draws joined Arabic letters but sizes text from each letter on its own
 * (the wider unjoined forms) and lays a whole sentence out left to right. So in Arabic every word gets its own box,
 * sized to its real shaped width (measured with opentype.js) and placed right to left by flexbox.
 */
function Words({
  text,
  rtl,
  size,
  weight = 400,
  style,
}: {
  text: string;
  rtl: boolean;
  size: number;
  weight?: 400 | 600;
  style?: React.CSSProperties;
}) {
  if (!rtl) return <div style={{ display: "flex", fontSize: size, ...style }}>{text}</div>;
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "row-reverse",
        flexWrap: "wrap",
        columnGap: Math.round(size * 0.27),
        fontSize: size,
        ...style,
      }}
    >
      {text.split(/\s+/).map((word, i) => {
        // The renderer's paragraph is left-to-right, so trailing punctuation would show on the wrong side of an
        // Arabic word ("دبي." → ".دبي"). Moving it to the front makes it display at the word's end.
        const shown = word.replace(/^(.*?)([.,،؛:!؟]+)$/u, "$2$1");
        return (
          <div key={i} style={{ display: "flex", whiteSpace: "nowrap", width: Math.ceil(measure[weight].getAdvanceWidth(shown, size)) }}>
            {shown}
          </div>
        );
      })}
    </div>
  );
}

export async function generateImageMetadata({ params }: { params: Params | Promise<Params> }) {
  const { lang } = await params;
  const locale: Locale = hasLocale(lang) ? lang : "en";
  return [{ id: "share", alt: getDictionary(locale).og.alt, size, contentType: "image/png" }];
}

export default async function OpengraphImage({ params }: { params: Promise<Params> }) {
  const { lang } = await params;
  const locale: Locale = hasLocale(lang) ? lang : "en";
  const { og } = getDictionary(locale);
  const rtl = locale === "ar";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: rtl ? "row-reverse" : "row",
          position: "relative",
          backgroundColor: "#05030c",
          backgroundImage:
            "radial-gradient(circle at 12% 8%, rgba(124,58,237,0.55), transparent 48%), radial-gradient(circle at 92% 30%, rgba(34,211,238,0.28), transparent 45%), radial-gradient(circle at 55% 110%, rgba(232,121,249,0.25), transparent 50%)",
          color: "white",
          fontFamily: "Readex Pro",
        }}
      >
        {/* Copy */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: rtl ? "flex-end" : "flex-start",
            justifyContent: "space-between",
            width: 720,
            padding: "64px",
            textAlign: rtl ? "right" : "left",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse needs a plain <img> */}
            <img src={mark} width={118} height={60} alt="" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={wordmark} width={295} height={30} alt="" />
          </div>

          <div style={{ display: "flex", flexDirection: "column", alignItems: rtl ? "flex-end" : "flex-start", gap: 26 }}>
            <div
              style={{
                display: "flex",
                flexDirection: rtl ? "row-reverse" : "row",
                alignItems: "center",
                gap: 12,
                padding: "10px 20px",
                borderRadius: 999,
                border: "1px solid rgba(255,255,255,0.14)",
                backgroundColor: "rgba(255,255,255,0.06)",
                fontSize: 22,
                color: "#ddd6fe",
              }}
            >
              <div style={{ width: 10, height: 10, borderRadius: 999, backgroundColor: "#22d3ee" }} />
              <Words text={og.badge} rtl={rtl} size={22} />
            </div>
            <Words
              text={og.headline}
              rtl={rtl}
              size={rtl ? 66 : 70}
              weight={600}
              style={{ fontWeight: 600, lineHeight: rtl ? 1.3 : 1.12, letterSpacing: rtl ? 0 : -1.5, justifyContent: "flex-start" }}
            />
            <Words text={og.sub} rtl={rtl} size={23} style={{ color: "rgba(255,255,255,0.66)" }} />
          </div>

          <div style={{ display: "flex", width: 220, height: 6, borderRadius: 999, backgroundImage: "linear-gradient(90deg, #8b5cf6, #e879f9, #22d3ee)" }} />
        </div>

        {/* Visual */}
        <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "center", position: "relative" }}>
          <div
            style={{
              position: "absolute",
              width: 440,
              height: 440,
              borderRadius: 999,
              backgroundImage: "radial-gradient(circle, rgba(139,92,246,0.55), rgba(34,211,238,0.12) 60%, transparent 72%)",
            }}
          />
          <div style={{ position: "absolute", width: 470, height: 470, borderRadius: 999, border: "2px dashed rgba(255,255,255,0.12)" }} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={scooter}
            width={480}
            height={320}
            alt=""
            style={rtl ? { transform: "scaleX(-1)" } : undefined}
          />
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Readex Pro", data: regular, weight: 400, style: "normal" },
        { name: "Readex Pro", data: semibold, weight: 600, style: "normal" },
      ],
    },
  );
}
