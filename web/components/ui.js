// Small reusable UI building blocks for SkyGuard AI.
// Keeps buttons, cards, risk badges, form inputs, and shared helpers consistent across pages.
import Link from "next/link";

// Shared Tailwind classes for text/email/password/select/textarea inputs on light cream & white cards.
export const inputClassName =
  "w-full rounded-xl border border-border bg-background/60 px-4 py-2.5 text-sm text-text placeholder-muted/70 outline-none transition-[border-color,box-shadow,background-color] duration-200 focus:border-primary focus:bg-surface focus:ring-4 focus:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-60";

// Shared label class for form fields.
export const labelClassName = "mb-1.5 block text-sm font-semibold text-text";

// Button visual styles keyed by variant name.
const BUTTON_VARIANTS = {
  primary:
    "bg-primary text-white shadow-[0_8px_20px_rgba(255,107,26,0.28)] hover:bg-primary-dark hover:-translate-y-0.5 active:translate-y-0",
  secondary:
    "border border-border bg-surface text-text shadow-xs hover:border-primary/40 hover:bg-background hover:-translate-y-0.5 active:translate-y-0",
  heroSecondary:
    "border border-white/25 bg-white/10 text-white backdrop-blur-sm hover:border-glow-orange/70 hover:bg-white/15 hover:-translate-y-0.5 active:translate-y-0",
  outline:
    "border border-border bg-background text-muted hover:border-primary/40 hover:text-text",
  orangeOutline:
    "border border-primary/35 bg-primary/8 text-primary-dark hover:border-primary/60 hover:bg-primary/15",
  danger:
    "bg-danger text-white shadow-xs hover:bg-[#DC2626]",
  dangerOutline:
    "border border-danger/35 bg-danger/8 text-[#B42318] hover:border-danger/60 hover:bg-danger/15",
};

const BUTTON_SIZES = {
  xs: "px-3 py-1.5 text-xs",
  sm: "px-3.5 py-1.5 text-xs",
  md: "px-5 py-2.5 text-sm",
  lg: "px-6 py-3 text-sm",
};

// Returns full class string for a button or link styled as a pill button.
export function getButtonClasses({
  variant = "primary",
  size = "md",
  className = "",
} = {}) {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-[transform,opacity,background-color,border-color,color] duration-200 motion-reduce:transition-none motion-reduce:hover:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0 cursor-pointer";
  const variantClasses = BUTTON_VARIANTS[variant] || BUTTON_VARIANTS.primary;
  const sizeClasses = BUTTON_SIZES[size] || BUTTON_SIZES.md;

  return `${base} ${variantClasses} ${sizeClasses} ${className}`.trim();
}

// Renders either a Next.js Link (when href is provided) or a standard HTML button.
export function Button({
  href,
  variant = "primary",
  size = "md",
  className = "",
  children,
  ...props
}) {
  const classes = getButtonClasses({ variant, size, className });

  if (href) {
    return (
      <Link href={href} className={classes} {...props}>
        {children}
      </Link>
    );
  }

  return (
    <button className={classes} {...props}>
      {children}
    </button>
  );
}

// Rounded-2xl white surface card with a soft warm border, shadow, and optional hover lift.
export function Card({ className = "", hover = false, children, ...props }) {
  const hoverClasses = hover
    ? "transition-[transform,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-[0_18px_40px_rgba(31,26,23,0.1)] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
    : "";

  return (
    <div
      className={`rounded-2xl border border-border bg-surface shadow-[0_12px_32px_rgba(31,26,23,0.06)] ${hoverClasses} ${className}`.trim()}
      {...props}
    >
      {children}
    </div>
  );
}

// Risk & status badge variants using our semantic colors (green, amber, red, etc.).
const BADGE_VARIANTS = {
  green: "border-success/30 bg-success/10 text-[#0B7A46]",
  amber: "border-warning/35 bg-warning/12 text-[#A86200]",
  red: "border-danger/30 bg-danger/10 text-[#C42B2B]",
  orange: "border-primary/30 bg-primary/10 text-primary-dark",
  sky: "border-accent/40 bg-accent/15 text-[#0369A1]",
  neutral: "border-border bg-background text-muted",
};

// Semantic risk badge classes keyed by Low / Medium / High risk level.
export const RISK_BADGE_CLASSES = {
  Low: BADGE_VARIANTS.green,
  Medium: BADGE_VARIANTS.amber,
  High: BADGE_VARIANTS.red,
};

// Maps a risk level label ("Low", "Medium", "High") to a Badge variant.
export function getRiskBadgeVariant(riskLevel) {
  if (riskLevel === "Low") return "green";
  if (riskLevel === "Medium") return "amber";
  if (riskLevel === "High") return "red";
  return "neutral";
}

// Picks a consistent bar fill color based on the prediction class name.
export function getClassBarColor(label) {
  const lower = String(label || "").toLowerCase();
  if (lower.includes("healthy") || lower.includes("normal")) {
    return "bg-success";
  }
  if (lower.includes("battery")) {
    return "bg-warning";
  }
  if (lower.includes("motor") || lower.includes("fault")) {
    return "bg-danger";
  }
  return "bg-primary";
}

// Small pill badge used for risk levels and feature tags.
export function Badge({ variant = "neutral", className = "", children }) {
  const variantClasses = BADGE_VARIANTS[variant] || BADGE_VARIANTS.neutral;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${variantClasses} ${className}`.trim()}
    >
      {children}
    </span>
  );
}

// Small inline SVG quadcopter icon used alongside the SkyGuard AI brand name.
export function DroneLogoIcon({ className = "h-7 w-7" }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Cross arms */}
      <path
        d="M8.5 8.5L23.5 23.5M23.5 8.5L8.5 23.5"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {/* Four rotor rings */}
      <circle cx="7.5" cy="7.5" r="3.5" stroke="currentColor" strokeWidth="2" />
      <circle cx="24.5" cy="7.5" r="3.5" stroke="currentColor" strokeWidth="2" />
      <circle cx="7.5" cy="24.5" r="3.5" stroke="currentColor" strokeWidth="2" />
      <circle cx="24.5" cy="24.5" r="3.5" stroke="currentColor" strokeWidth="2" />
      {/* Central fuselage */}
      <rect x="12.5" y="11" width="7" height="10" rx="3.5" fill="currentColor" />
      {/* Subtle sky-blue sensor dot */}
      <circle cx="16" cy="14.5" r="1.4" fill="#38BDF8" />
    </svg>
  );
}
