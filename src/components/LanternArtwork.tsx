import React, { useId } from "react";

export function LanternIcon({
  size = 44,
  className,
}: {
  size?: number;
  className?: string;
}) {
  const gradientId = useId();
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
        <radialGradient id={gradientId} cx="50%" cy="52%" r="55%">
          <stop offset="0%" stopColor="#FFF6D6" />
          <stop offset="55%" stopColor="#F5C963" />
          <stop offset="100%" stopColor="#C98722" />
        </radialGradient>
      </defs>
      {/* Lantern body */}
      <path
        d="M14 18C14 10 22 6 32 6C42 6 50 10 50 18L44 56C43 60 38 62 32 62C26 62 21 60 20 56L14 18Z"
        fill={`url(#${gradientId})`}
        stroke="#FCE39D"
        strokeWidth="1.6"
      />
      {/* Ribs */}
      <path
        d="M23 8C21 24 22 44 25 60"
        stroke="#B87718"
        strokeOpacity="0.45"
        strokeWidth="1.2"
      />
      <path
        d="M41 8C43 24 42 44 39 60"
        stroke="#B87718"
        strokeOpacity="0.45"
        strokeWidth="1.2"
      />
      {/* Sun emblem inspired by Tanglaw II lanterns */}
      <circle cx="32" cy="33" r="6.5" fill="#B87718" fillOpacity="0.32" />
      <circle cx="32" cy="33" r="3.5" fill="#FFF7DF" fillOpacity="0.85" />
      {/* Rim and flame */}
      <ellipse
        cx="32"
        cy="59"
        rx="11"
        ry="3"
        fill="#6A3B12"
        stroke="#E8C15A"
        strokeWidth="1.2"
      />
      <path
        d="M32 64C30 68 30 72 32 74C34 72 34 68 32 64Z"
        fill="#FBE28E"
      />
    </svg>
  );
}

export function SkyLanternBackdrop() {
  return (
    <div
      aria-hidden="true"
      style={{
        position: "fixed",
        inset: 0,
        pointerEvents: "none",
        overflow: "hidden",
        zIndex: 0,
      }}
    >
      <div
        style={{
          position: "absolute",
          top: "7%",
          left: "6%",
          opacity: 0.22,
          transform: "rotate(-6deg)",
        }}
      >
        <LanternIcon size={46} />
      </div>
      <div
        style={{
          position: "absolute",
          top: "14%",
          right: "7%",
          opacity: 0.25,
          transform: "rotate(7deg)",
        }}
      >
        <LanternIcon size={54} />
      </div>
      <div
        style={{
          position: "absolute",
          top: "42%",
          left: "3%",
          opacity: 0.13,
          transform: "rotate(4deg)",
        }}
      >
        <LanternIcon size={32} />
      </div>
      <div
        style={{
          position: "absolute",
          bottom: "12%",
          right: "5%",
          opacity: 0.16,
          transform: "rotate(-5deg)",
        }}
      >
        <LanternIcon size={38} />
      </div>
    </div>
  );
}
