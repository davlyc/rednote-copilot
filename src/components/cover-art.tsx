import type { CSSProperties } from "react";
import { PILLAR_MAP } from "@/lib/catalog";
import type { CoverCopy, CoverTemplateId, PillarId } from "@/lib/types";

const SERIF =
  '"Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", "Noto Serif SC", "Songti SC", Georgia, serif';
const SANS =
  '"Avenir Next", "Helvetica Neue", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", Arial, sans-serif';

const TEMPLATE_LABELS: Record<CoverTemplateId, string> = {
  note: "STUDY NOTE",
  night: "NIGHT LIBRARY",
  poster: "BOLD NOTE",
};

function estimatedLineWidth(line: string, size: number): number {
  return Array.from(line).reduce((total, char) => {
    if (/\s/.test(char)) return total + size * 0.32;
    const code = char.codePointAt(0) ?? 0;
    const isFullWidth = code >= 0x2e80;
    return total + size * (isFullWidth ? 1 : 0.58);
  }, 0);
}

function headlineSize(template: CoverTemplateId, headline: string): number {
  const lines = headline.split("\n");
  const base = template === "night" ? 40 : template === "poster" ? 46 : 41;
  const available = template === "note" ? 282 : template === "night" ? 286 : 292;
  const letterSpacing = 0.4;

  let size = base;
  while (
    size > 24 &&
    lines.some(
      (line) =>
        estimatedLineWidth(line, size) - letterSpacing * Array.from(line).length >
        available,
    )
  ) {
    size -= 1;
  }

  if (lines.length > 2) {
    size = Math.max(24, size - Math.min(10, (lines.length - 2) * 4));
  }

  return Math.max(24, size);
}

function clampStyle(lines: number): CSSProperties {
  return {
    display: "-webkit-box",
    WebkitBoxOrient: "vertical",
    WebkitLineClamp: lines,
    overflow: "hidden",
  };
}

interface CoverArtProps {
  template: CoverTemplateId;
  cover: CoverCopy;
  pillar: PillarId;
  author: string;
}

export function CoverArt({ template, cover, pillar, author }: CoverArtProps) {
  const pillarInfo = PILLAR_MAP[pillar];
  const size = headlineSize(template, cover.headline);
  const authorLabel = `${author} · 留学手记`;

  if (template === "night") {
    return (
      <div
        style={{
          width: 360,
          height: 480,
          position: "relative",
          overflow: "hidden",
          backgroundColor: "#0E161B",
          backgroundImage:
            "radial-gradient(circle at 84% 8%, rgba(240,176,92,0.34), transparent 44%), linear-gradient(160deg, #18252E 0%, #0E161B 72%)",
          color: "#F6ECDD",
          fontFamily: SANS,
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 14,
            border: "1px solid rgba(246,236,221,0.15)",
            borderRadius: 16,
          }}
        />
        <div
          style={{
            position: "absolute",
            right: 20,
            top: 164,
            writingMode: "vertical-rl",
            fontSize: 9,
            letterSpacing: 7,
            color: "rgba(246,236,221,0.3)",
            fontFamily: SANS,
          }}
        >
          夜间自习室
        </div>
        <div
          style={{
            position: "relative",
            zIndex: 2,
            height: "100%",
            padding: "34px 40px 32px 34px",
            display: "flex",
            flexDirection: "column",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "flex-start",
              justifyContent: "space-between",
              gap: 16,
            }}
          >
            <div
              style={{
                fontSize: 10.5,
                letterSpacing: 1.8,
                lineHeight: 1.6,
                color: "#E8B678",
                fontWeight: 600,
                ...clampStyle(2),
              }}
            >
              {cover.kicker}
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                fontSize: 8.5,
                letterSpacing: 1.6,
                color: "rgba(246,236,221,0.55)",
                whiteSpace: "nowrap",
                paddingTop: 2,
              }}
            >
              <span
                style={{
                  width: 5,
                  height: 5,
                  borderRadius: 999,
                  backgroundColor: "#F0B468",
                }}
              />
              {pillarInfo.englishName.toUpperCase()}
            </div>
          </div>

          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              padding: "18px 0 14px",
              minHeight: 0,
            }}
          >
            <div
              style={{
                fontFamily: SERIF,
                fontWeight: 600,
                fontSize: size,
                lineHeight: 1.32,
                letterSpacing: -0.3,
                color: "#F7EEE1",
                whiteSpace: "pre-line",
                wordBreak: "break-word",
                textWrap: "balance",
                ...clampStyle(5),
              }}
            >
              {cover.headline}
            </div>
            <div
              style={{
                width: 42,
                height: 2,
                backgroundColor: "#F0B468",
                margin: "26px 0 0",
                opacity: 0.9,
              }}
            />
            <div
              style={{
                marginTop: 18,
                fontSize: 14.5,
                lineHeight: 1.75,
                color: "#BDB5A7",
                ...clampStyle(3),
              }}
            >
              {cover.subline}
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderTop: "1px solid rgba(246,236,221,0.14)",
              paddingTop: 13,
              fontSize: 10,
              letterSpacing: 0.4,
            }}
          >
            <span style={{ color: "rgba(246,236,221,0.72)", fontWeight: 500 }}>
              {authorLabel}
            </span>
            <span
              style={{
                color: "rgba(240,180,104,0.72)",
                fontSize: 8.5,
                letterSpacing: 1.8,
              }}
            >
              {TEMPLATE_LABELS.night}
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (template === "poster") {
    return (
      <div
        style={{
          width: 360,
          height: 480,
          position: "relative",
          overflow: "hidden",
          backgroundColor: "#C64A37",
          backgroundImage:
            "radial-gradient(circle at 16% 0%, rgba(255,225,198,0.24), transparent 38%), linear-gradient(155deg, #CD543E 0%, #BF4131 100%)",
          color: "#FFF6E9",
          fontFamily: SANS,
        }}
      >
        <div
          style={{
            position: "absolute",
            width: 270,
            height: 270,
            borderRadius: "50%",
            border: "1.5px solid rgba(255,246,233,0.26)",
            top: -104,
            right: -86,
          }}
        />
        <div
          style={{
            position: "absolute",
            width: 82,
            height: 82,
            borderRadius: "50%",
            backgroundColor: "rgba(31,40,44,0.16)",
            top: 96,
            right: -26,
          }}
        />
        <div
          style={{
            position: "absolute",
            left: 30,
            top: 152,
            width: 14,
            height: 48,
            backgroundColor: "#1F282C",
          }}
        />
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            height: 12,
            backgroundColor: "#1F282C",
          }}
        />
        <div
          style={{
            position: "relative",
            zIndex: 2,
            height: "100%",
            padding: "32px 32px 32px 36px",
            display: "flex",
            flexDirection: "column",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "flex-start",
              justifyContent: "space-between",
              gap: 16,
            }}
          >
            <div
              style={{
                fontSize: 10.5,
                letterSpacing: 1.8,
                lineHeight: 1.6,
                color: "#FFF6E9",
                fontWeight: 600,
                maxWidth: 210,
                ...clampStyle(2),
              }}
            >
              {cover.kicker}
            </div>
            <div
              style={{
                backgroundColor: "#1F282C",
                color: "#FFF6E9",
                fontSize: 8.5,
                letterSpacing: 1.7,
                padding: "6px 10px",
                borderRadius: 999,
                whiteSpace: "nowrap",
              }}
            >
              VOL. 01
            </div>
          </div>

          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              padding: "20px 0 22px",
              minHeight: 0,
            }}
          >
            <div
              style={{
                fontFamily: SERIF,
                fontWeight: 700,
                fontSize: size,
                lineHeight: 1.18,
                letterSpacing: -0.4,
                color: "#FFF7EB",
                whiteSpace: "pre-line",
                wordBreak: "break-word",
                textWrap: "balance",
                ...clampStyle(4),
              }}
            >
              {cover.headline}
            </div>
            <div
              style={{
                marginTop: 26,
                paddingTop: 15,
                borderTop: "1px solid rgba(255,246,233,0.42)",
                fontSize: 14.5,
                lineHeight: 1.65,
                color: "#FFEBDD",
                fontWeight: 500,
                ...clampStyle(3),
              }}
            >
              {cover.subline}
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
            }}
          >
            <span
              style={{
                backgroundColor: "#FFF6E9",
                color: "#1F282C",
                fontSize: 10,
                fontWeight: 600,
                letterSpacing: 0.2,
                padding: "6px 12px",
                borderRadius: 999,
                whiteSpace: "nowrap",
              }}
            >
              {authorLabel}
            </span>
            <span
              style={{
                fontSize: 8.5,
                letterSpacing: 1.8,
                color: "rgba(255,246,233,0.78)",
                whiteSpace: "nowrap",
              }}
            >
              {TEMPLATE_LABELS.poster}
            </span>
          </div>
        </div>
      </div>
    );
  }

  const accent = pillarInfo.color;

  return (
    <div
      style={{
        width: 360,
        height: 480,
        position: "relative",
        overflow: "hidden",
        backgroundColor: "#F4EEE2",
        backgroundImage:
          "repeating-linear-gradient(to bottom, transparent 0, transparent 37px, rgba(29,38,43,0.055) 37px, rgba(29,38,43,0.055) 38px)",
        color: "#1E292D",
        fontFamily: SANS,
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 0,
          bottom: 0,
          left: 34,
          width: 1,
          backgroundColor: "rgba(193,74,57,0.26)",
        }}
      />
      <div
        style={{
          position: "absolute",
          width: 150,
          height: 150,
          borderRadius: "50%",
          border: `1px solid ${accent}33`,
          top: -56,
          right: -52,
        }}
      />
      <div
        style={{
          position: "absolute",
          top: 22,
          right: 28,
          width: 48,
          height: 14,
          borderRadius: 2,
          backgroundColor: `${accent}2E`,
          transform: "rotate(3deg)",
        }}
      />
      <div
        style={{
          position: "relative",
          zIndex: 2,
          height: "100%",
          padding: "32px 30px 28px 48px",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: 14,
            paddingRight: 4,
          }}
        >
          <div
            style={{
              fontSize: 10.5,
              letterSpacing: 1.5,
              lineHeight: 1.6,
              color: accent,
              fontWeight: 700,
              maxWidth: 200,
              ...clampStyle(2),
            }}
          >
            {cover.kicker}
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 5,
              fontSize: 8.5,
              letterSpacing: 1.4,
              color: "#7B7263",
              whiteSpace: "nowrap",
              paddingTop: 2,
            }}
          >
            <span
              style={{
                width: 5,
                height: 5,
                borderRadius: 999,
                backgroundColor: accent,
              }}
            />
            {pillarInfo.englishName.toUpperCase()}
          </div>
        </div>

        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            padding: "18px 0 16px",
            minHeight: 0,
          }}
        >
          <div
            style={{
              fontFamily: SERIF,
              fontWeight: 700,
              fontSize: size,
              lineHeight: 1.3,
              letterSpacing: -0.4,
              color: "#20292D",
              whiteSpace: "pre-line",
              wordBreak: "break-word",
              textWrap: "balance",
              ...clampStyle(5),
            }}
          >
            {cover.headline}
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 7,
              marginTop: 22,
            }}
          >
            <span
              style={{
                display: "inline-block",
                width: 44,
                height: 8,
                backgroundColor: `${accent}38`,
                borderRadius: 2,
              }}
            />
            <span
              style={{
                display: "inline-block",
                width: 8,
                height: 8,
                borderRadius: 999,
                backgroundColor: accent,
              }}
            />
          </div>
          <div
            style={{
              marginTop: 16,
              fontSize: 14.5,
              lineHeight: 1.75,
              color: "#5B6058",
              ...clampStyle(3),
            }}
          >
            {cover.subline}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
            borderTop: "1px solid rgba(29,38,43,0.14)",
            paddingTop: 13,
            fontSize: 10,
          }}
        >
          <span style={{ color: "#4B514C", fontWeight: 500 }}>
            {authorLabel}
          </span>
          <span
            style={{
              color: "#857C6E",
              fontSize: 8.5,
              letterSpacing: 1.6,
            }}
          >
            {TEMPLATE_LABELS.note}
          </span>
        </div>
      </div>
    </div>
  );
}
