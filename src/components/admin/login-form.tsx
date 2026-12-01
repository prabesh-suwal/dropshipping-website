"use client";

import { useActionState } from "react";
import { TriangleAlert } from "lucide-react";
import { signIn } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { Field, TextInput } from "@/components/ui/field";

export function LoginForm() {
  const [state, action, pending] = useActionState(signIn, {} as { error?: string });

  return (
    <form action={action} className="mt-8 space-y-5">
      <Field label="Password" error={state?.error}>
        {({ id, invalid, describedBy }) => (
          <TextInput
            id={id}
            name="password"
            type="password"
            required
            autoFocus
            autoComplete="current-password"
            invalid={invalid}
            aria-describedby={describedBy}
          />
        )}
      </Field>

      <Button type="submit" size="lg" disabled={pending} className="w-full">
        {pending ? "Checking" : "Sign in"}
      </Button>

      <p className="flex items-start gap-2 text-[0.8125rem] leading-relaxed text-ink-faint">
        <TriangleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
        Staff only. This console shows customer contact details and uploaded media.
      </p>
    </form>
  );
}
