import React, { useId } from "react";
import Image from "next/image";

export function LanternIcon({
  size = 44,
  className,
}: {
  size?: number;
  className?: string;
}) {
  const gradientId = useId();
  const coreId = useId();
  return (
    <svg
      width={size}
      height={Math.round(size * 1.25)}
      viewBox="0 0 64 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <radialGradient id={gradientId} cx="50%" cy="56%" r="54%">
          <stop offset="0%" stopColor="#FFF7DC" />
          <stop offset="52%" stopColor="#F1C35A" />
          <stop offset="100%" stopColor="#B87A1B" />
        </radialGradient>
        <radialGradient id={coreId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFFDF5" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#F5C963" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* Lantern canopy and paper shell */}
      <path
        d="M15 19C15 10.5 22.5 6.5 32 6.5C41.5 6.5 49 10.5 49 19L43.5 55.5C42.5 59.5 38 61.5 32 61.5C26 61.5 21.5 59.5 20.5 55.5L15 19Z"
        fill={`url(#${gradientId})`}
        stroke="#FBE39E"
        strokeWidth="1.4"
      />
      {/* Delicate bamboo ribs */}
      <path
        d="M23.5 8.5C21.5 24 22.5 44 25.5 59.5"
        stroke="#8B5610"
        strokeOpacity="0.42"
        strokeWidth="1"
      />
      <path
        d="M40.5 8.5C42.5 24 41.5 44 38.5 59.5"
        stroke="#8B5610"
        strokeOpacity="0.42"
        strokeWidth="1"
      />
      <line
        x1="16.5"
        y1="28"
        x2="47.5"
        y2="28"
        stroke="#8B5610"
        strokeOpacity="0.28"
        strokeWidth="0.9"
      />
      {/* Warm inner light core */}
      <circle cx="32" cy="40" r="10" fill={`url(#${coreId})`} />
      {/* Rim and steady flame */}
      <ellipse
        cx="32"
        cy="59"
        rx="10.5"
        ry="2.6"
        fill="#5D320F"
        stroke="#E4B854"
        strokeWidth="1.1"
      />
      <path
        d="M32 63.5C30.2 67.2 30.2 71.2 32 73.4C33.8 71.2 33.8 67.2 32 63.5Z"
        fill="#FCE59B"
      />
    </svg>
  );
}

const MERIDIAN_NUMERALS = [
  { label: "IX", angleDeg: -60 },
  { label: "X", angleDeg: -40 },
  { label: "XI", angleDeg: -20 },
  { label: "XII", angleDeg: 0 },
  { label: "I", angleDeg: 20 },
  { label: "II", angleDeg: 40 },
  { label: "III", angleDeg: 60 },
] as const;

export function RomanMeridianArc({ className }: { className?: string }) {
  const cx = 320;
  const cy = 228;
  const outerR = 204;
  const innerR = 178;
  const textR = 191;

  const ticks = [];
  for (let deg = -75; deg <= 75; deg += 5) {
    const rad = ((deg - 90) * Math.PI) / 180;
    const isMajor = deg % 20 === 0;
    const r1 = isMajor ? outerR - 9 : outerR - 4;
    const r2 = outerR;
    ticks.push({
      key: deg,
      x1: cx + r1 * Math.cos(rad),
      y1: cy + r1 * Math.sin(rad),
      x2: cx + r2 * Math.cos(rad),
      y2: cy + r2 * Math.sin(rad),
      major: isMajor,
    });
  }

  return (
    <svg
      viewBox="0 0 640 240"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      {/* Architectural meridian arch */}
      <path
        d="M 116 228 A 204 204 0 0 1 524 228"
        stroke="#D4A441"
        strokeOpacity="0.34"
        strokeWidth="1"
      />
      <path
        d="M 142 228 A 178 178 0 0 1 498 228"
        stroke="#D4A441"
        strokeOpacity="0.2"
        strokeWidth="0.9"
      />
      <path
        d="M 164 228 A 156 156 0 0 1 476 228"
        stroke="#D4A441"
        strokeOpacity="0.12"
        strokeWidth="0.75"
        strokeDasharray="2 5"
      />

      {/* Fine horizon rule */}
      <line
        x1="48"
        y1="228"
        x2="592"
        y2="228"
        stroke="#D4A441"
        strokeOpacity="0.2"
        strokeWidth="0.9"
      />

      {/* Degree ticks */}
      {ticks.map((t) => (
        <line
          key={t.key}
          x1={t.x1.toFixed(2)}
          y1={t.y1.toFixed(2)}
          x2={t.x2.toFixed(2)}
          y2={t.y2.toFixed(2)}
          stroke="#E7C26B"
          strokeOpacity={t.major ? "0.45" : "0.2"}
          strokeWidth={t.major ? "1.1" : "0.7"}
        />
      ))}

      {/* Roman numerals along the zenith arc */}
      {MERIDIAN_NUMERALS.map((item) => {
        const rad = ((item.angleDeg - 90) * Math.PI) / 180;
        const x = cx + textR * Math.cos(rad);
        const y = cy + textR * Math.sin(rad);
        return (
          <text
            key={item.label}
            x={x.toFixed(2)}
            y={y.toFixed(2)}
            fill="#F4D684"
            fillOpacity="0.48"
            fontSize="11"
            fontFamily="Georgia, serif"
            letterSpacing="0.08em"
            textAnchor="middle"
            dominantBaseline="central"
            transform={`rotate(${item.angleDeg}, ${x.toFixed(2)}, ${y.toFixed(2)})`}
          >
            {item.label}
          </text>
        );
      })}

      {/* Zenith plumb needle */}
      <line
        x1={cx}
        y1={cy - innerR + 6}
        x2={cx}
        y2={cy - 118}
        stroke="#F4D684"
        strokeOpacity="0.24"
        strokeWidth="0.85"
      />
      <circle cx={cx} cy={cy - innerR + 6} r="2" fill="#F4D684" fillOpacity="0.45" />
    </svg>
  );
}

export function TanglawTitlePlate({
  eventName,
  variant = "hero",
  headingLevel = "h1",
  className,
}: {
  eventName: string;
  variant?: "hero" | "poster" | "stage";
  headingLevel?: "h1" | "h2";
  className?: string;
}) {
  const isDefaultTitle = eventName.trim().toLowerCase() === "tanglaw ii";
  const maxWidth =
    variant === "stage"
      ? "min(86vw, 600px)"
      : variant === "poster"
        ? "min(100%, 310px)"
        : "min(92vw, 500px)";

  if (!isDefaultTitle) {
    const Heading = headingLevel;
    return (
      <Heading
        className={className}
        style={{
          fontFamily: "var(--font-serif), Georgia, serif",
          fontSize:
            variant === "stage"
              ? "clamp(2.4rem, 5.5vw, 4rem)"
              : variant === "poster"
                ? "1.9rem"
                : "clamp(2.4rem, 6vw, 3.6rem)",
          fontWeight: 600,
          letterSpacing: "0.08em",
          color: "var(--brass-bright)",
          textTransform: "uppercase",
        }}
      >
        {eventName}
      </Heading>
    );
  }

  const Heading = headingLevel;
  return (
    <div
      className={className}
      style={{
        width: maxWidth,
        margin: "0 auto",
        position: "relative",
        zIndex: 2,
      }}
    >
      <Heading className="sr-only">{eventName}</Heading>
      <Image
        src="/art/tanglaw-title-3d.png"
        alt=""
        width={1142}
        height={195}
        priority={variant === "hero"}
        style={{
          width: "100%",
          height: "auto",
          display: "block",
          filter: "drop-shadow(0 12px 24px rgba(8, 3, 15, 0.55))",
          userSelect: "none",
        }}
      />
    </div>
  );
}

const PINPRICK_STARS = [
  { top: "6%", left: "11%", size: 2, twinkle: "slow" },
  { top: "9%", left: "26%", size: 1.5, twinkle: "none" },
  { top: "4%", left: "41%", size: 2, twinkle: "normal" },
  { top: "8%", left: "63%", size: 1.5, twinkle: "none" },
  { top: "5%", left: "79%", size: 2, twinkle: "slow" },
  { top: "13%", left: "91%", size: 1.5, twinkle: "normal" },
  { top: "16%", left: "18%", size: 1.5, twinkle: "none" },
  { top: "19%", left: "73%", size: 2, twinkle: "none" },
  { top: "22%", left: "8%", size: 1.5, twinkle: "slow" },
  { top: "24%", left: "88%", size: 1.5, twinkle: "none" },
  { top: "11%", left: "51%", size: 1.5, twinkle: "none" },
  { top: "29%", left: "94%", size: 2, twinkle: "none" },
] as const;

export function SkyLanternBackdrop() {
  return (
    <div className="twilight-sky" aria-hidden="true">
      {/* Quiet upper-zenith starfield */}
      {PINPRICK_STARS.map((star, idx) => (
        <span
          key={idx}
          className={`twilight-star ${
            star.twinkle === "normal"
              ? "twilight-star-twinkle"
              : star.twinkle === "slow"
                ? "twilight-star-twinkle-slow"
                : ""
          }`}
          style={{
            top: star.top,
            left: star.left,
            width: `${star.size}px`,
            height: `${star.size}px`,
          }}
        />
      ))}

      {/* Two staggered, unhurried falling stars in the upper twilight sky */}
      <span className="shooting-star shooting-star-a" />
      <span className="shooting-star shooting-star-b" />

      {/* Three depth-layered lanterns framing the outer margins */}
      <div
        className="sky-lantern-drift sky-lantern-drift-a sky-lantern-side-hide"
        style={{ top: "12%", left: "5%", opacity: 0.34 }}
      >
        <LanternIcon size={40} />
      </div>

      <div
        className="sky-lantern-drift sky-lantern-drift-b sky-lantern-side-hide"
        style={{ top: "17%", right: "6%", opacity: 0.4 }}
      >
        <LanternIcon size={48} />
      </div>

      <div
        className="sky-lantern-drift sky-lantern-drift-c"
        style={{ top: "48%", right: "2.5%", opacity: 0.16 }}
      >
        <LanternIcon size={26} />
      </div>
    </div>
  );
}

export function BrassSealEmblem({
  size = 32,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <circle
        cx="16"
        cy="16"
        r="14.2"
        stroke="#8D6319"
        strokeWidth="1.2"
      />
      <circle
        cx="16"
        cy="16"
        r="11.2"
        stroke="#C8AD7A"
        strokeWidth="0.9"
        strokeDasharray="1.6 1.8"
      />
      {/* Delicate centered lantern flame motif */}
      <path
        d="M16 9.5C18.2 12.6 19.6 14.8 19.6 17.1C19.6 19.1 18 20.7 16 20.7C14 20.7 12.4 19.1 12.4 17.1C12.4 14.8 13.8 12.6 16 9.5Z"
        stroke="#8D6319"
        strokeWidth="1.15"
        fill="#F4D684"
        fillOpacity="0.45"
      />
      <line
        x1="12.5"
        y1="22.4"
        x2="19.5"
        y2="22.4"
        stroke="#8D6319"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
    </svg>
  );
}
