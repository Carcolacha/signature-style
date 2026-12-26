import type { ButtonHTMLAttributes, ReactNode } from "react";

export type SigButtonVariant = "primary" | "secondary" | "ghost" | "destructive";
export type SigButtonSize = "sm" | "md" | "lg";

export interface SigButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: SigButtonVariant;
  size?: SigButtonSize;
  staticMotion?: boolean;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<SigButtonVariant, string> = {
  primary:
    "bg-accent text-on-accent border border-transparent hover:brightness-95",
  secondary:
    "bg-surface text-ink-bright border border-hairline-strong hover:bg-inset",
  ghost:
    "bg-transparent text-ink border border-transparent hover:bg-surface hover:text-ink-bright",
  destructive:
    "bg-sig-crimson text-on-accent border border-transparent hover:brightness-95",
};

const SIZE_CLASSES: Record<SigButtonSize, string> = {
  sm: "min-h-8 px-3 py-1.5 text-xs gap-1.5",
  md: "min-h-10 px-4 py-2 text-sm gap-2",
  lg: "min-h-11 px-5 py-2.5 text-base gap-2",
};

export function SigButton({
  variant = "primary",
  size = "md",
  staticMotion = false,
  className = "",
  type = "button",
  children,
  ...rest
}: SigButtonProps) {
  const pressClass = staticMotion ? "" : "enabled:active:scale-[0.96]";

  return (
    <button
      type={type}
      className={[
        "inline-flex cursor-pointer items-center justify-center rounded-ui font-medium",
        "transition-[transform,background-color,border-color,color] duration-150 ease-out",
        "disabled:cursor-not-allowed disabled:opacity-50",
        pressClass,
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...rest}
    >
      {children}
    </button>
  );
}
