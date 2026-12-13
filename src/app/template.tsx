import { ViewTransition } from "react";

/**
 * A template remounts on every navigation (a layout does not), which is what
 * lets the old page exit and the new one enter. The animation itself is plain
 * CSS in globals.css and is switched off for reduced motion.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter="page-in" exit="page-out" default="none">
      {children}
    </ViewTransition>
  );
}
