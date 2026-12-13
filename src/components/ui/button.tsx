import Link from "next/link";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "ghost";
type Size = "sm" | "md" | "lg";

const BASE =
  "inline-flex items-center justify-center gap-2 font-medium whitespace-nowrap rounded-sm " +
  "transition-[background-color,border-color,color,box-shadow,transform] duration-150 " +
  "disabled:pointer-events-none disabled:opacity-45 active:translate-y-px active:scale-[0.99]";

const VARIANTS: Record<Variant, string> = {
  // The single place the action red is allowed to carry weight.
  primary:
    // The label colour is a token: white on day scarlet, near-black on night
    // vermillion. Both are 5.2:1.
    "bg-cargo text-oncargo " +
    "shadow-[0_1px_2px_color-mix(in_oklab,var(--color-cargo-deep)_35%,transparent),0_8px_20px_-10px_color-mix(in_oklab,var(--color-cargo)_70%,transparent)] " +
    "hover:-translate-y-px hover:brightness-110",
  secondary:
    "bg-surface text-ink border border-hairline-strong hover:border-ink-faint hover:bg-surface-sunk",
  ghost: "text-ink-muted hover:text-ink hover:bg-surface-sunk",
};

const SIZES: Record<Size, string> = {
  sm: "h-11 px-4 text-sm",
  md: "h-11 px-5 text-base",
  lg: "h-[3.25rem] px-7 text-base",
};

interface CommonProps {
  variant?: Variant;
  size?: Size;
  className?: string;
  children: React.ReactNode;
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  ...props
}: CommonProps & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button className={cn(BASE, VARIANTS[variant], SIZES[size], className)} {...props} />;
}

export function ButtonLink({
  variant = "primary",
  size = "md",
  className,
  href,
  ...props
}: CommonProps & { href: string } & Omit<React.ComponentProps<typeof Link>, "href">) {
  return (
    <Link href={href} className={cn(BASE, VARIANTS[variant], SIZES[size], className)} {...props} />
  );
}
