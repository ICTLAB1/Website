"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

import { captureAttribution } from "@/lib/attribution-client";

/**
 * Records where the visitor came from, on every page view.
 *
 * Deliberately separate from the Meta pixel: the lead source is first-party, is
 * sent nowhere until a form is submitted, and must work whether or not an ad
 * pixel is configured.
 */
export function AttributionCapture() {
  const pathname = usePathname();

  useEffect(() => {
    captureAttribution();
  }, [pathname]);

  return null;
}
