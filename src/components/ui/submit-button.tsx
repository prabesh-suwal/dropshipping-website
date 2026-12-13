"use client";

import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { Button } from "./button";

type ButtonProps = React.ComponentProps<typeof Button>;

/**
 * A submit button that answers the tap at once: it disables itself (so a
 * double-click can't send a server action twice) and swaps its label for a
 * spinner while the enclosing form's action is in flight. Must sit inside a
 * <form> whose `action` is a function.
 */
export function SubmitButton({
  children,
  pendingLabel,
  ...props
}: Omit<ButtonProps, "type" | "disabled"> & { pendingLabel?: string }) {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending} aria-busy={pending || undefined} {...props}>
      {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
      {pending && pendingLabel ? pendingLabel : children}
    </Button>
  );
}
