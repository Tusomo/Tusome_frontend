"use client";

import {
  spring,
  transition,
  useShouldReduceMotion,
} from "@animate-ui/react/utils/motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { Button } from "@/components/ui/button";

const pressSpring = spring.press;
const labelTransition = transition.swap;
const LABEL_OFFSET = 4;

type PaginationControlsProps = {
  page: number;
  numPages: number;
  count: number;
  onPageChange: (page: number) => void;
  disabled?: boolean;
};

export function PaginationControls({
  page,
  numPages,
  count,
  onPageChange,
  disabled = false,
}: PaginationControlsProps) {
  const reduceMotion = useShouldReduceMotion();

  if (count === 0) return null;

  return (
    <div className="flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-center">
      <p className="text-xs text-muted-foreground">
        Page{" "}
        <span className="inline-grid align-baseline [&>*]:col-start-1 [&>*]:row-start-1">
          <AnimatePresence initial={false}>
            <motion.span
              key={page}
              initial={{
                opacity: 0,
                y: reduceMotion ? 0 : LABEL_OFFSET,
                filter: reduceMotion ? "blur(0px)" : "blur(2px)",
              }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{
                opacity: 0,
                y: reduceMotion ? 0 : -LABEL_OFFSET,
                filter: reduceMotion ? "blur(0px)" : "blur(2px)",
              }}
              transition={labelTransition}
            >
              {page}
            </motion.span>
          </AnimatePresence>
        </span>{" "}
        of {Math.max(numPages, 1)} · {count} {count === 1 ? "item" : "items"}
      </p>
      <div className="flex items-center gap-2">
        <motion.span
          className="inline-flex"
          whileTap={{ scale: 0.97 }}
          transition={pressSpring}
        >
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(page - 1)}
            disabled={disabled || page <= 1}
          >
            <ChevronLeft className="size-4" aria-hidden />
            Previous
          </Button>
        </motion.span>
        <motion.span
          className="inline-flex"
          whileTap={{ scale: 0.97 }}
          transition={pressSpring}
        >
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(page + 1)}
            disabled={disabled || page >= numPages}
          >
            Next
            <ChevronRight className="size-4" aria-hidden />
          </Button>
        </motion.span>
      </div>
    </div>
  );
}
