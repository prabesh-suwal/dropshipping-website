import Image from "next/image";
import Link from "next/link";
import { BRAND } from "@/lib/brand";
import { cn } from "@/lib/cn";

/**
 * The brand artwork is a raster logo in two colourings (see
 * scripts/make-brand-assets.mjs): navy for light surfaces and a light one for
 * dark surfaces. Every surface on the site follows the theme, the hero and the
 * other bands included (light in day, deep navy in night), so both are
 * rendered and CSS shows the right one (`night:` is the theme variant from
 * globals.css). No flash, no client JavaScript.
 */
const FILES = {
  lockup: { ink: "/brand/logo.png", light: "/brand/logo-light.png" },
  mark: { ink: "/brand/mark.png", light: "/brand/mark-light.png" },
} as const;

type Shape = keyof typeof FILES;

function Art({
  shape,
  className,
  sizes,
  eager,
}: {
  shape: Shape;
  /** Set the height here (h-8); the width follows from the artwork's own proportions. */
  className?: string;
  sizes: string;
  eager?: boolean;
}) {
  const { width, height } = BRAND[shape];
  const common = {
    width,
    height,
    sizes,
    loading: eager ? ("eager" as const) : undefined,
  };

  return (
    <>
      <Image
        src={FILES[shape].ink}
        alt=""
        className={cn("w-auto night:hidden", className)}
        {...common}
      />
      <Image
        src={FILES[shape].light}
        alt=""
        className={cn("hidden w-auto night:block", className)}
        {...common}
      />
    </>
  );
}

/** The box on its own, for tight spots. Give it a height, e.g. `h-6`. */
export function LogoMark({ className }: { className?: string }) {
  return <Art shape="mark" className={className} sizes="48px" />;
}

/** The full logo as a link home. */
export function Logo({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      className={cn("inline-flex min-h-11 items-center", className)}
      aria-label="Droppershub home"
    >
      <Art shape="lockup" eager sizes="190px" className="h-8 sm:h-9" />
    </Link>
  );
}
