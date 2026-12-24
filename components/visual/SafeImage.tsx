"use client";

import Image, { type ImageProps } from "next/image";
import { useState, type ReactNode } from "react";

/**
 * next/image that never shows a broken image.
 * 1. Optimized image (fast, cached by Next.js).
 * 2. If the optimizer fails (e.g. the WordPress server is slow and the
 *    upstream fetch times out), load the original file directly.
 * 3. If that fails too, render the `fallback` (e.g. a pack illustration).
 */
export function SafeImage({ fallback, alt, ...props }: ImageProps & { fallback: ReactNode }) {
  const [stage, setStage] = useState<0 | 1 | 2>(0);
  if (stage === 2) return <>{fallback}</>;
  return (
    <Image
      key={stage}
      {...props}
      alt={alt}
      unoptimized={stage === 1 || props.unoptimized}
      onError={() => setStage((s) => (s === 0 ? 1 : 2))}
    />
  );
}
