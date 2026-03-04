import { memo } from "react";

// ── Inline SVG icon matching the favicon gradient ───────────────────────────

function LogoIcon({ size = 28 }: Readonly<{ size?: number }>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className="shrink-0"
    >
      <defs>
        <linearGradient id="reelBg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#7c3aed" />
          <stop offset="100%" stopColor="#db2777" />
        </linearGradient>
      </defs>
      <rect width="100" height="100" rx="24" fill="url(#reelBg)" />
      <rect
        x="25"
        y="20"
        width="50"
        height="60"
        rx="6"
        fill="none"
        stroke="#ffffff"
        strokeWidth="5"
      />
      <rect
        x="15"
        y="30"
        width="70"
        height="40"
        rx="4"
        fill="none"
        stroke="#fbcfe8"
        strokeWidth="5"
        opacity="0.8"
      />
      <circle cx="50" cy="50" r="10" fill="#ffffff" />
      <circle cx="50" cy="50" r="4" fill="#db2777" />
    </svg>
  );
}

// ── Full brand mark (icon + wordmark) ───────────────────────────────────────

interface BrandProps {
  size?: "sm" | "md" | "lg";
  showTagline?: boolean;
}

const sizeConfig = {
  sm: { icon: 22, text: "text-base", gap: "gap-2" },
  md: { icon: 32, text: "text-xl", gap: "gap-2.5" },
  lg: { icon: 40, text: "text-3xl", gap: "gap-3" },
} as const;

function Brand({ size = "md", showTagline = false }: Readonly<BrandProps>) {
  const { icon, text, gap } = sizeConfig[size];

  return (
    <div className="flex flex-col items-center">
      <div className={`flex items-center ${gap}`}>
        <LogoIcon size={icon} />
        <span
          className={`${text} font-bold tracking-tight bg-linear-to-r from-violet-600 to-pink-600 bg-clip-text text-transparent`}
        >
          WrapReel
        </span>
      </div>
      {showTagline && (
        <p className="text-slate-400 text-sm mt-1.5 tracking-wide">
          Reframe · Customize · Export
        </p>
      )}
    </div>
  );
}

export { LogoIcon };
export default memo(Brand);
