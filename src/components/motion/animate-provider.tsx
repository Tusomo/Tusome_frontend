"use client";

import type { ReactNode } from "react";

import { AnimateUIProvider } from "@animate-ui/react/provider";
import { ReducedMotionConfig } from "@animate-ui/react/utils/motion";

type AnimateProviderProps = {
  children: ReactNode;
};

/**
 * Single motion configuration for the whole app.
 *
 * `AnimateUIProvider` owns the shared token table (springs, durations, easings)
 * so the Animate UI primitives and our own `motion` elements move at the same
 * pace; `ReducedMotionConfig` turns movement into a plain fade whenever the
 * visitor asks the operating system for reduced motion.
 */
export function AnimateProvider({ children }: AnimateProviderProps) {
  return (
    <AnimateUIProvider>
      <ReducedMotionConfig>{children}</ReducedMotionConfig>
    </AnimateUIProvider>
  );
}
