import React from "react";
import { cn } from "@/lib/utils";

/** Shimmering placeholder used instead of spinners while content loads */
export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div aria-hidden className={cn("shimmer rounded-md", className)} {...props} />;
}
