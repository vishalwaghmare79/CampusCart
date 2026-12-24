const VARIANTS = {
  primary: "bg-accent text-white hover:bg-accent-strong",
  sun: "bg-sun text-ink hover:bg-sun-strong",
  secondary: "border border-field bg-raised text-ink hover:border-ink",
  danger: "bg-danger text-white hover:opacity-90",
  dark: "text-white hover:bg-white/10",
  quiet: "text-ink hover:bg-surface",
};

export const buttonStyles = (variant = "primary", className = "") =>
  `inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-5 text-center font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant]} ${className}`;

export const inputStyles =
  "block min-h-11 w-full rounded-lg border border-field bg-raised px-3 py-2 text-base text-ink placeholder:text-muted/70 hover:border-muted focus:border-accent focus:outline-2 focus:outline-offset-0 focus:outline-accent/30";
