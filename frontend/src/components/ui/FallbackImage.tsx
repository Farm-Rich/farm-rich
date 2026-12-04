"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

interface FallbackImageProps {
  src: string;
  fallbackSrc: string;
  alt: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
}

/**
 * Optimized next/image wrapper using fill layout inside a relative parent.
 * Falls back gracefully to an unoptimized placeholder URL if the primary image fails.
 */
export function FallbackImage({
  src,
  fallbackSrc,
  alt,
  className = "",
  sizes = "(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw",
  priority = false,
}: FallbackImageProps) {
  const [imgSrc, setImgSrc] = useState(src);
  const [usingFallback, setUsingFallback] = useState(false);

  useEffect(() => {
    setImgSrc(src);
    setUsingFallback(false);
  }, [src]);

  return (
    <Image
      src={imgSrc}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      unoptimized={
        usingFallback ||
        imgSrc.startsWith("data:") ||
        imgSrc.startsWith("blob:")
      }
      className={className}
      onError={() => {
        if (!usingFallback && imgSrc !== fallbackSrc) {
          setImgSrc(fallbackSrc);
          setUsingFallback(true);
        }
      }}
    />
  );
}
