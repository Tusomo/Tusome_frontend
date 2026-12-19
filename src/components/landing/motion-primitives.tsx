"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

const SPRING_SNAPPY = {
  type: "spring" as const,
  stiffness: 420,
  damping: 26,
};

export function Reveal({
  children,
  className,
  delay = 0,
  y = 14,
  immediate = false,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  immediate?: boolean;
}) {
  if (immediate) {
    return (
      <motion.div
        initial={{ opacity: 1, y }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay, ease: [0.22, 1, 0.36, 1] }}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 1, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: "some" }}
      transition={{ duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function InteractiveCard({
  children,
  className,
  tilt = 0,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  tilt?: number;
  delay?: number;
}) {
  const tiltClass =
    tilt < 0
      ? "md:-rotate-2 md:hover:rotate-0"
      : tilt > 0
        ? "md:rotate-2 md:hover:rotate-0"
        : "";

  return (
    <motion.div
      initial={{ opacity: 1, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: "some" }}
      whileHover={{ y: -6, scale: 1.015 }}
      whileTap={{ scale: 0.985 }}
      transition={{
        y: SPRING_SNAPPY,
        scale: SPRING_SNAPPY,
        delay,
      }}
      className={cn(
        "transition-transform duration-300 ease-out will-change-transform",
        tiltClass,
        className,
      )}
    >
      {children}
    </motion.div>
  );
}

export function TactilePill({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.span
      whileHover={{ y: -2, scale: 1.02 }}
      whileTap={{ y: 1, scale: 0.96 }}
      transition={SPRING_SNAPPY}
      className={cn("inline-flex", className)}
    >
      {children}
    </motion.span>
  );
}
